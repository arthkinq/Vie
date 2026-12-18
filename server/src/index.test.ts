import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { after, test } from 'node:test'

process.env.DB_PATH = ':memory:'
const { app } = await import('./index.ts')
const { db } = await import('./db.ts')

const server = app.listen(0)
await once(server, 'listening')
const url = `http://localhost:${(server.address() as AddressInfo).port}/api`

after(() => {
  server.close()
})

function send(method: string, path: string, body?: object, token?: string) {
  return fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
}

test('returns movies from the database', async () => {
  const res = await send('GET', '/movies')
  const movies = await res.json()

  assert.equal(res.status, 200)
  assert.ok(movies.length > 0)
  assert.ok(Array.isArray(movies[0].genres))
})

test('registers, logs in by mail and saves a rating', async () => {
  const user = { username: 'vika', mail: 'vika@mail.ru', password: 'Password123' }
  assert.equal((await send('POST', '/auth/register', user)).status, 201)

  const login = await send('POST', '/auth/login', {
    login: 'vika@mail.ru',
    password: 'Password123',
  })
  const { token } = await login.json()
  assert.equal(login.status, 200)

  const rating = { value: 8, review: 'Хороший фильм' }
  assert.equal((await send('PUT', '/ratings/1', rating, token)).status, 200)

  const ratings = await send('GET', '/ratings', undefined, token)
  assert.deepEqual(await ratings.json(), [{ movieId: 1, ...rating }])
})

test('does not register the same user twice', async () => {
  const user = { username: 'julia', mail: 'julia@mail.ru', password: 'Password123' }
  await send('POST', '/auth/register', user)

  assert.equal((await send('POST', '/auth/register', user)).status, 400)
})

test('rejects a wrong password', async () => {
  const user = { username: 'alina', mail: 'alina@mail.ru', password: 'Password123' }
  await send('POST', '/auth/register', user)

  const res = await send('POST', '/auth/login', { login: 'alina', password: 'wrong-password' })
  assert.equal(res.status, 401)
})

test('does not give ratings without a token', async () => {
  const res = await fetch(`${url}/ratings`)
  assert.equal(res.status, 401)
})


test('adds, gets and deletes bookmarks for authorized user', async () => {
  const user = { username: 'arthur', mail: 'arthur@mail.ru', password: 'Password123' }
  await send('POST', '/auth/register', user)

  const login = await send('POST', '/auth/login', {
    login: 'arthur@mail.ru',
    password: 'Password123',
  })
  const { token } = await login.json()

  const addRes = await send('PUT', '/bookmarks/1', undefined, token)
  assert.equal(addRes.status, 204)

  const getRes = await send('GET', '/bookmarks', undefined, token)
  assert.equal(getRes.status, 200)
  assert.deepEqual(await getRes.json(), [1])

  const delRes = await send('DELETE', '/bookmarks/1', undefined, token)
  assert.equal(delRes.status, 204)

  const getEmptyRes = await send('GET', '/bookmarks', undefined, token)
  assert.deepEqual(await getEmptyRes.json(), [])
})

test('does not give bookmarks without a token', async () => {
  const res = await fetch(`${url}/bookmarks`)
  assert.equal(res.status, 401)
})

test('returns 404 when bookmarking non-existent movie', async () => {
  const user = { username: 'arthur', mail: 'arthur@mail.ru', password: 'Password123' }
  await send('POST', '/auth/register', user)
  const login = await send('POST', '/auth/login', { login: 'arthur@mail.ru', password: 'Password123' })
  const { token } = await login.json()

  const res = await send('PUT', '/bookmarks/99999', undefined, token)
  assert.equal(res.status, 404)
  assert.deepEqual(await res.json(), { error: 'Фильм не найден' })
})

test('caches poster images', async () => {
  const res = await fetch(`${url}/posters/the-great-gatsby.jpg`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('cache-control') ?? '', /max-age=604800/)
})


test('returns public reviews for a movie and skips empty ones', async () => {
  const first = await send('POST', '/auth/register', {
    username: 'reviewer1',
    mail: 'reviewer1@mail.ru',
    password: 'Password123',
  })
  const { token: token1 } = await first.json()

  const second = await send('POST', '/auth/register', {
    username: 'reviewer2',
    mail: 'reviewer2@mail.ru',
    password: 'Password123',
  })
  const { token: token2 } = await second.json()

  await send('PUT', '/ratings/2', { value: 9, review: 'Отличное кино' }, token1)
  await send('PUT', '/ratings/2', { value: 7, review: '   ' }, token2)

  const res = await fetch(`${url}/movies/2/reviews`)
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), [
    { username: 'reviewer1', value: 9, review: 'Отличное кино' },
  ])

  const missing = await fetch(`${url}/movies/99999/reviews`)
  assert.equal(missing.status, 404)
})

test('creates, lists and deletes tickets only for owner', async () => {
  const ownerRes = await send('POST', '/auth/register', {
    username: 'ticket_owner',
    mail: 'owner@mail.ru',
    password: 'Password123',
  })
  const { token: ownerToken } = await ownerRes.json()

  const otherRes = await send('POST', '/auth/register', {
    username: 'ticket_other',
    mail: 'other@mail.ru',
    password: 'Password123',
  })
  const { token: otherToken } = await otherRes.json()

  const image1 = 'data:image/png;base64,AAAA'
  const image2 = 'data:image/png;base64,BBBB'

  const created1 = await send('POST', '/tickets', { movieId: 1, image: image1 }, ownerToken)
  assert.equal(created1.status, 201)
  const ticket1 = await created1.json()
  assert.equal(ticket1.movieId, 1)
  assert.equal(ticket1.image, image1)
  assert.ok(ticket1.createdAt)

  const created2 = await send('POST', '/tickets', { movieId: 2, image: image2 }, ownerToken)
  assert.equal(created2.status, 201)
  const ticket2 = await created2.json()

  const listRes = await send('GET', '/tickets', undefined, ownerToken)
  assert.equal(listRes.status, 200)
  const list = await listRes.json()
  assert.deepEqual(
    list.map((t: { id: number }) => t.id),
    [ticket2.id, ticket1.id],
  )

  assert.equal((await send('DELETE', `/tickets/${ticket1.id}`, undefined, otherToken)).status, 204)
  assert.equal((await (await send('GET', '/tickets', undefined, ownerToken)).json()).length, 2)

  assert.equal((await send('DELETE', `/tickets/${ticket1.id}`, undefined, ownerToken)).status, 204)
  assert.equal((await send('DELETE', `/tickets/${ticket2.id}`, undefined, ownerToken)).status, 204)
  assert.deepEqual(await (await send('GET', '/tickets', undefined, ownerToken)).json(), [])
})

test('validates ticket requests and enforces storage limit', async () => {
  assert.equal((await fetch(`${url}/tickets`)).status, 401)

  const userRes = await send('POST', '/auth/register', {
    username: 'ticket_limit',
    mail: 'limit@mail.ru',
    password: 'Password123',
  })
  const { token } = await userRes.json()

  const badImage = await send('POST', '/tickets', { movieId: 1, image: 'not-a-data-url' }, token)
  assert.equal(badImage.status, 400)

  const badMovie = await send(
    'POST',
    '/tickets',
    { movieId: 99999, image: 'data:image/png;base64,AAAA' },
    token,
  )
  assert.equal(badMovie.status, 404)

  const user = db.prepare('SELECT id FROM users WHERE username = ?').get('ticket_limit') as {
    id: number
  }
  const insert = db.prepare(
    'INSERT INTO tickets (user_id, movie_id, image, created_at) VALUES (?, ?, ?, ?)',
  )
  db.exec('BEGIN')
  try {
    for (let i = 0; i < 1000; i++) {
      insert.run(user.id, 1, 'data:image/png;base64,AA', '2026-12-16T00:00:00.000Z')
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  try {
    const overLimit = await send(
      'POST',
      '/tickets',
      { movieId: 1, image: 'data:image/png;base64,BBBB' },
      token,
    )
    assert.equal(overLimit.status, 507)
  } finally {
    db.prepare('DELETE FROM tickets WHERE user_id = ?').run(user.id)
  }
})