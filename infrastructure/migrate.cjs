const { readdir, readFile } = require('node:fs/promises')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { Client } = require('pg')

async function migrate() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    await client.query('SELECT pg_advisory_lock(36211927)')
    await client.query('CREATE SCHEMA IF NOT EXISTS trippath_migrations')
    await client.query('REVOKE ALL ON SCHEMA trippath_migrations FROM PUBLIC')
    await client.query('CREATE TABLE IF NOT EXISTS trippath_migrations.applied (name text PRIMARY KEY, checksum text NOT NULL)')
    const { rows } = await client.query('SELECT name, checksum FROM trippath_migrations.applied')
    const applied = new Map(rows.map(row => [row.name, row.checksum]))
    const directory = path.join(__dirname, 'migrations')
    for (const name of (await readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort()) {
      const contents = await readFile(path.join(directory, name), 'utf8')
      const checksum = createHash('sha256').update(contents).digest('hex')
      if (applied.has(name)) {
        if (applied.get(name) !== checksum) throw new Error('Applied migration has changed: ' + name)
        continue
      }
      await client.query('BEGIN')
      try {
        await client.query(contents)
        await client.query('INSERT INTO trippath_migrations.applied VALUES ($1, $2)', [name, checksum])
        await client.query('COMMIT')
        console.log('Applied ' + name)
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      }
    }
  } finally {
    await client.end()
  }
}

migrate().catch(error => {
  console.error(error)
  process.exitCode = 1
})
