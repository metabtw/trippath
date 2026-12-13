const { setTimeout } = require('node:timers/promises')
const { randomUUID } = require('node:crypto')
const { Pool } = require('pg')

const authUrl = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
const mailUrl = process.env.TRIPPATH_MAIL_URL ?? 'http://127.0.0.1:54324'
const apiUrl = process.env.TRIPPATH_API_URL ?? 'http://127.0.0.1:4000/api/v1'
const defaultPassword = 'Trippath-Local-Test-49!'
const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]'])

function localOnly() {
  const site = process.env.TRIPPATH_SITE_URL ?? 'http://localhost:3000'
  for (const target of [authUrl, mailUrl, apiUrl, site, process.env.DATABASE_URL]) {
    if (!target || !localHosts.has(new URL(target).hostname)) {
      throw new Error('These tests require the local TripPath stack')
    }
  }
}

function testAccount() {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12)
  return { email: 'traveler-' + suffix + '@trippath.test', username: 'traveler_' + suffix, password: defaultPassword }
}

async function auth(path, body) {
  const response = await fetch(authUrl + '/auth/v1' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: process.env.SUPABASE_PUBLISHABLE_KEY ?? 'local-development' },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

async function emailLink(email, type = 'email') {
  const query = new URLSearchParams({ query: 'to:' + email })
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const result = await fetch(mailUrl + '/api/v1/search?' + query)
    if (!result.ok) throw new Error('Mailpit search failed')
    const { messages = [] } = await result.json()
    for (const message of messages) {
      const response = await fetch(mailUrl + '/api/v1/message/' + message.ID)
      const { HTML = '' } = await response.json()
      const links = [...HTML.matchAll(/href="([^"]+)"/gi)]
      for (const [, href] of links) {
        const url = new URL(href.replaceAll('&amp;', '&'))
        if (url.pathname === '/auth/confirm' && url.searchParams.get('type') === type) return url
      }
    }
    await setTimeout(200)
  }
  throw new Error('TripPath confirmation link did not reach Mailpit')
}

async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(apiUrl + path, {
    method,
    headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

async function cleanup(accounts) {
  localOnly()
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    await pool.query('DELETE FROM trippath.profiles WHERE id IN (SELECT id FROM auth.users WHERE email = ANY($1::text[]))',
      [accounts.map(account => account.email)])
    await pool.query('DELETE FROM auth.users WHERE email = ANY($1::text[])', [accounts.map(account => account.email)])
  } finally {
    await pool.end()
  }
}

module.exports = { apiUrl, auth, cleanup, emailLink, localOnly, request, testAccount }
