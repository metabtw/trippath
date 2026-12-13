const { existsSync } = require('node:fs')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')

const env = resolve(__dirname, '../.env')
if (existsSync(env)) process.loadEnvFile(env)

const entry = resolve(process.argv[2])
process.argv.splice(1, 1)
import(pathToFileURL(entry).href).catch(error => {
  console.error(error)
  process.exitCode = 1
})
