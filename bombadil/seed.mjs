/**
 * seed.mjs — seed data for Bombadil runs (CI and local).
 *
 * Mirrors e2e/helpers/auth.ts: creates the E2E teacher record in DynamoDB
 * Local and mints a real next-auth v4 JWT session token (no auth bypass in
 * app code; minting requires NEXTAUTH_SECRET, which only the test runner
 * knows). Then creates a few word lists through the real POST /api/lists
 * endpoint so the dashboard, editor, and present chart have content for
 * Bombadil to explore.
 *
 * Prints exactly one line to stdout: the cookie to pass to Bombadil, e.g.
 *   next-auth.session-token=<token>; Path=/; HttpOnly
 * All progress logging goes to stderr so CI can capture stdout directly.
 *
 * Environment:
 *   NEXTAUTH_SECRET   required; must match the running server's secret
 *   BASE_URL          app origin (default http://localhost:3200)
 *   DYNAMODB_ENDPOINT DynamoDB Local endpoint (default http://localhost:8000)
 *   USER_TABLE_NAME   users table (default c-shepherd-users)
 *
 * Local/CI only. Never run this against production data.
 */
import { encode } from 'next-auth/jwt'
import { DynamoDBDocument } from '@aws-sdk/lib-dynamodb'
import { DynamoDB } from '@aws-sdk/client-dynamodb'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3200'
const SECRET = process.env.NEXTAUTH_SECRET
if (!SECRET) {
  console.error('NEXTAUTH_SECRET must be set (it must match the server under test)')
  process.exit(1)
}

const E2E_USER_ID = 'e2e-test-user'
const E2E_USER_EMAIL = 'e2e@example.com'
const E2E_USER_NAME = 'E2E Teacher'

const client = DynamoDBDocument.from(
  new DynamoDB({
    region: 'us-east-1',
    endpoint: process.env.DYNAMODB_ENDPOINT ?? 'http://localhost:8000',
    // DynamoDB Local accepts any credentials; hyphen-free dummy values,
    // same convention as the e2e suite.
    credentials: {
      accessKeyId: 'e2edummyid0000000001',
      secretAccessKey: 'e2edummysecret00000000000000000000000001',
    },
  })
)

// Same key format as src/lib/db-utils.ts getUserKeys(). Idempotent.
await client.put({
  TableName: process.env.USER_TABLE_NAME ?? 'c-shepherd-users',
  Item: {
    PK: 'e2e-test-user',
    SK: 'e2e-test-profile',
    id: E2E_USER_ID,
    email: E2E_USER_EMAIL,
    name: E2E_USER_NAME,
    words: [],
    sounds: [],
    spelling: [],
  },
})
console.error('seeded e2e user')

const token = await encode({
  secret: SECRET,
  token: { sub: E2E_USER_ID, email: E2E_USER_EMAIL, name: E2E_USER_NAME },
  maxAge: 30 * 24 * 60 * 60,
})
const cookie = `next-auth.session-token=${token}; Path=/; HttpOnly`

const lists = [
  {
    name: 'Week 5: Long A',
    patterns: [
      { id: 'p1', sound: 'long a', pattern: 'a_e', frequency: 'common', words: ['cake', 'bake', 'name'] },
      { id: 'p2', sound: 'long a', pattern: 'ai', frequency: 'less-common', words: ['rain', 'train'] },
      { id: 'p3', sound: 'long a', pattern: 'ay', frequency: 'common', words: ['play', 'day', 'say'] },
    ],
  },
  {
    name: 'Week 6: R-controlled',
    patterns: [
      { id: 'p1', sound: 'ar', pattern: 'ar', frequency: 'common', words: ['car', 'star', 'park'] },
      { id: 'p2', sound: 'or', pattern: 'or', frequency: 'common', words: ['fork', 'corn'] },
    ],
  },
  {
    name: 'Week 7: Short vowels',
    patterns: [
      { id: 'p1', sound: 'short a', pattern: 'a', frequency: 'common', words: ['cat', 'map', 'sand'] },
      { id: 'p2', sound: 'short i', pattern: 'i', frequency: 'common', words: ['pig', 'sit', 'fish'] },
    ],
  },
]

for (const list of lists) {
  const response = await fetch(`${BASE_URL}/api/lists`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(list),
  })
  if (!response.ok) {
    console.error(`seeding list "${list.name}" failed: HTTP ${response.status}`)
    console.error(await response.text())
    process.exit(1)
  }
  console.error(`seeded list "${list.name}"`)
}

console.log(cookie)
