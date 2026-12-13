const test = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { canShareStop, draftSchema, parseExpenseMinor, publishSchema, slugify, summarizeExpenses } = require('../packages/validation/dist')

const draft = {
  title: 'Route', description: '', city: 'İstanbul', country: 'Türkiye',
  startDate: null, endDate: null, experience: 'planned', visibility: 'public', travelers: 3,
  currency: 'TRY', shareExpenses: false, expensesComplete: false, version: 0, expenses: [],
  days: [],
}

test('rounds per-person costs in integer minor units', () => {
  assert.deepEqual(summarizeExpenses([550, 500, 499], 3), { totalMinor: 1549, perPersonMinor: 516 })
  assert.deepEqual(summarizeExpenses([], 1), { totalMinor: 0, perPersonMinor: 0 })
})

test('validates currencies and preserves international destination slugs', () => {
  assert.equal(slugify('Iğdır / Türkiye'), 'igdir-turkiye')
  assert.equal(slugify('東京'), '東京')
  assert.ok(draftSchema.safeParse(draft).success)
  assert.ok(!draftSchema.safeParse({ ...draft, currency: 'ZZZ' }).success)
  assert.ok(!draftSchema.safeParse({ ...draft, startDate: '2027-05-01', endDate: '2027-04-01' }).success)
})

test('drafts can be incomplete while public trips require visible named stops', () => {
  const itinerary = category => [{ id: randomUUID(), title: '', stops: [{
    id: randomUUID(), category, name: 'Place', time: null, notes: '', rating: null, coordinates: null, sensitive: false,
  }] }]
  const hotelOnly = { ...draft, days: itinerary('hotel') }
  assert.ok(!publishSchema.safeParse(hotelOnly).success)
  assert.ok(publishSchema.safeParse({ ...hotelOnly, experience: 'completed' }).success)
  assert.ok(publishSchema.safeParse({ ...hotelOnly, visibility: 'private' }).success)
  assert.ok(!canShareStop({ category: 'restaurant', sensitive: true }, true))
  const day = itinerary('restaurant')[0]
  day.stops[0].name = ''
  assert.ok(draftSchema.safeParse({ ...draft, days: [day] }).success)
  assert.ok(!publishSchema.safeParse({ ...draft, days: [day] }).success)
})

test('reads minor units for currencies with zero, two, and three fraction digits', () => {
  assert.equal(parseExpenseMinor('19,50', 'TRY'), 1950)
  assert.equal(parseExpenseMinor('180', 'JPY'), 180)
  assert.equal(parseExpenseMinor('1.026', 'KWD'), 1026)
  assert.equal(parseExpenseMinor('1.026', 'EUR'), null)
  assert.equal(parseExpenseMinor('19.00', 'XYZ'), null)
})
