const { readFileSync, writeFileSync } = require('node:fs')
const { randomBytes } = require('node:crypto')
const { resolve } = require('node:path')

const path = resolve(__dirname, '../.env')
const example = readFileSync(resolve(__dirname, '../.env.example'), 'utf8')
const contents = example.replace(/^GOTRUE_JWT_SECRET=$/m, 'GOTRUE_JWT_SECRET=' + randomBytes(48).toString('hex'))
try {
  writeFileSync(path, contents, { mode: 0o600, flag: 'wx' })
  console.log('Created a local .env file')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Using the existing .env file')
}
