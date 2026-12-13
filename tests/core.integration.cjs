const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { test } = require('node:test')
const { auth, cleanup, emailLink, localOnly, request, testAccount } = require('./local-auth.cjs')

function ok(response, status = 200) {
  assert.equal(response.status, status, JSON.stringify(response.body))
  return response.body
}

async function signUp(account) {
  const result = await auth('/signup', { email: account.email, password: account.password })
  assert.equal(result.status, 200)
  assert.equal(result.body.access_token, undefined)
  assert.equal((await auth('/token?grant_type=password', { email: account.email, password: account.password })).status, 400)
  const link = await emailLink(account.email)
  const verified = await auth('/verify', { type: 'email', token_hash: link.searchParams.get('token_hash') })
  assert.equal(verified.status, 200)
  assert.ok(verified.body.access_token)
  await ok(await request('/profiles/me', {
    token: verified.body.access_token, method: 'PUT',
    body: { username: account.username, displayName: account.username, visibility: 'public' },
  }))
  return verified.body.access_token
}

const stop = (overrides = {}) => ({
  id: randomUUID(), name: 'A public stop', category: 'restaurant', time: '12:30',
  coordinates: { latitude: 41.024, longitude: 28.975 }, notes: 'Personal notes belong to the original traveler.',
  rating: 8, sensitive: false, ...overrides,
})

test('a verified traveler can publish, discover, save, and privately remix real stored routes', async t => {
  localOnly()
  const author = testAccount()
  const reader = testAccount()
  t.after(() => cleanup([author, reader]))
  const authorToken = await signUp(author)
  const readerToken = await signUp(reader)
  const tripId = ok(await request('/me/trips', { token: authorToken, method: 'POST' }), 201).id
  const initial = ok(await request('/me/trips/' + tripId, { token: authorToken }))
  assert.equal(initial.visibility, 'private')
  assert.equal(initial.publication, 'draft')
  assert.equal((await request('/trips/' + tripId)).status, 404)
  assert.equal((await request('/me/trips/' + tripId)).status, 401)
  assert.equal((await request('/me/trips/' + tripId, { token: readerToken })).status, 404)
  assert.equal((await request('/me/trips/' + tripId, { token: readerToken, method: 'DELETE' })).status, 404)
  assert.equal((await request('/me/trips/' + tripId, { token: 'a-false-token' })).status, 401)
  assert.equal((await request('/me/trips/' + tripId + '/publish', {
    token: authorToken, method: 'POST', body: { version: 0 },
  })).status, 400)

  const first = stop()
  const second = stop({ name: 'A second stop', category: 'museum', coordinates: null })
  const hotel = stop({ name: 'Private hotel name', category: 'hotel', coordinates: { latitude: 50, longitude: 10 } })
  const home = stop({ name: 'Sensitive home address', sensitive: true })
  const draft = {
    ...initial, title: 'Weekend in İstanbul ' + author.username, city: 'İstanbul', country: 'Türkiye',
    visibility: 'public', startDate: '2027-04-03', endDate: '2027-04-04', travelers: 2, currency: 'EUR',
    shareExpenses: true, expensesComplete: true,
    expenses: [{ category: 'food', amountMinor: 1300 }, { category: 'accommodation', amountMinor: 9999 }],
    days: [{ id: randomUUID(), title: 'Includes the private hotel name', stops: [first, second, hotel, home] }],
  }

  const save = body => request('/me/trips/' + tripId, { token: authorToken, method: 'PUT', body })
  const { version } = ok(await save(draft))
  assert.equal(version, 1)
  assert.equal((await save(draft)).status, 409)
  const rearranged = { ...draft, version, days: [{ ...draft.days[0], stops: [second, first, hotel, home] }] }
  const concurrent = await Promise.all([save(rearranged), save(rearranged)])
  assert.deepEqual(concurrent.map(response => response.status).sort(), [200, 409])
  const owned = ok(await request('/me/trips/' + tripId, { token: authorToken }))
  assert.deepEqual(owned.days[0].stops.map(item => item.id), [second.id, first.id, hotel.id, home.id])
  assert.equal(owned.expenses.length, 2)

  const { slug } = ok(await request('/me/trips/' + tripId + '/publish', {
    token: authorToken, method: 'POST', body: { version: owned.version },
  }), 201)
  const detail = ok(await request('/trips/' + encodeURIComponent(slug)))
  assert.equal(detail.dayCount, 1)
  assert.equal(detail.stopCount, 2)
  assert.equal(detail.startDate, null)
  assert.equal(detail.days[0].title, '')
  assert.equal(detail.days[0].stops[1].coordinates.latitude, 41.024)
  assert.equal(detail.budget.totalMinor, 1300)
  assert.equal(detail.budget.perPersonMinor, 650)
  assert.equal(detail.budget.complete, false)
  assert.deepEqual(detail.expenses, [{ category: 'food', amountMinor: 1300 }])
  assert.doesNotMatch(JSON.stringify(detail), /private hotel|sensitive home|9999/i)

  const filtered = ok(await request('/trips?' + new URLSearchParams({ q: author.username, experience: 'planned' })))
  assert.deepEqual(filtered.items.map(item => item.id), [tripId])
  const city = ok(await request('/destinations/turkiye/istanbul'))
  assert.equal(city.city.name, 'İstanbul')
  assert.equal(ok(await request('/profiles/by-username/' + author.username)).completedTrips, 0)

  for (let replay = 0; replay < 2; replay += 1) ok(await request('/me/saved/' + tripId, { token: readerToken, method: 'PUT' }))
  const saved = ok(await request('/me/saved/' + tripId, { token: readerToken }))
  assert.equal(saved.saved, true)
  assert.deepEqual(ok(await request('/me/saved', { token: readerToken })).items.map(item => item.id), [tripId])

  const remixId = ok(await request('/trips/' + tripId + '/remix', { token: readerToken, method: 'POST' }), 201).id
  const remix = ok(await request('/me/trips/' + remixId, { token: readerToken }))
  assert.equal(remix.visibility, 'private')
  assert.equal(remix.experience, 'planned')
  assert.equal(remix.startDate, null)
  assert.deepEqual(remix.expenses, [])
  assert.deepEqual(remix.days[0].stops.map(item => [item.name, item.time, item.notes, item.rating]),
    [[second.name, null, '', null], [first.name, null, '', null]])
  assert.ok(!remix.days[0].stops.some(item => item.id === first.id || item.id === second.id))
  assert.equal((await request('/trips/' + remixId)).status, 404)

  const collision = await request('/me/trips/' + remixId, {
    token: readerToken, method: 'PUT', body: { ...remix, days: draft.days },
  })
  assert.equal(collision.status, 409)
  assert.deepEqual(ok(await request('/me/trips/' + remixId, { token: readerToken })).days, remix.days)

  const progressPath = '/me/trips/' + remixId + '/progress'
  const ownRemix = '/me/trips/' + remixId
  const finishDay = ownRemix + '/days/' + remix.days[0].id + '/complete'
  const [visit, skip] = remix.days[0].stops
  const progress = (stopId, status) => request(progressPath, { token: readerToken, method: 'PATCH', body: { stopId, status } })
  assert.equal((await request(progressPath, { token: authorToken })).status, 404)
  assert.equal((await request(finishDay, { token: readerToken, method: 'POST' })).status, 409)
  assert.equal(ok(await progress(visit.id, 'visited')).stops[visit.id], 'visited')
  assert.equal(ok(await progress(skip.id, 'skipped')).stops[skip.id], 'skipped')
  assert.equal(ok(await request(finishDay, { token: readerToken, method: 'POST' }), 201).days[remix.days[0].id], true)
  ok(await request(ownRemix + '/complete', { token: readerToken, method: 'POST' }), 201)
  const completed = ok(await request(ownRemix, { token: readerToken }))
  assert.equal(completed.experience, 'completed')
  const { version: completedVersion } = ok(await request(ownRemix, {
    token: readerToken, method: 'PUT', body: { ...completed, visibility: 'public' },
  }))
  ok(await request(ownRemix + '/publish', { token: readerToken, method: 'POST', body: { version: completedVersion } }), 201)
  assert.equal(ok(await request('/trips/' + remixId)).source.slug, slug)

  const filter = '?limit=1&q=' + author.username
  const firstPage = ok(await request('/trips' + filter))
  assert.equal(firstPage.items.length, 1)
  assert.ok(firstPage.nextCursor)
  const secondPage = ok(await request('/trips' + filter + '&cursor=' + firstPage.nextCursor))
  assert.equal(secondPage.items.length, 1)
  assert.notEqual(secondPage.items[0].id, firstPage.items[0].id)
  assert.equal(secondPage.nextCursor, null)

  ok(await request('/profiles/me', {
    token: authorToken, method: 'PUT', body: { username: author.username, displayName: 'Author', visibility: 'private' },
  }))
  assert.equal((await request('/trips/' + tripId)).status, 404)
  assert.equal((await request('/profiles/by-username/' + author.username)).status, 404)
  assert.equal(ok(await request('/trips/' + remixId)).source, null)
  assert.deepEqual(ok(await request('/me/saved', { token: readerToken })).items, [])
  assert.equal((await request('/trips/' + tripId + '/remix', { token: readerToken, method: 'POST' })).status, 404)
})
