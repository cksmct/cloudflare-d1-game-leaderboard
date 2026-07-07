import { Hono } from 'hono'
import { cors } from 'hono/cors'

type Bindings = {
  DB: D1Database
  GAME_SECRET_KEY: string
}

const app = new Hono<{ Bindings: Bindings }>()

// Allow cross-origin requests from your game frontend
app.use('/*', cors())

// 1. Fetch Top 100 Leaderboard
app.get('/api/leaderboard', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      `SELECT player_name, score, team_name, created_at 
       FROM leaderboard 
       ORDER BY score DESC 
       LIMIT 100`
    ).all()
    
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, error: 'Failed to fetch leaderboard' }, 500)
  }
})

// 2. Submit New Score
app.post('/api/score', async (c) => {
  const body = await c.req.json()
  const { player_name, score, team_name, hash } = body

  // Basic anti-cheat: ensure the frontend calculated the hash using the secret key
  // Hash formula: sha256(player_name + score + team_name + GAME_SECRET_KEY)
  const expectedHash = await generateHash(`${player_name}${score}${team_name}${c.env.GAME_SECRET_KEY}`)
  
  if (hash !== expectedHash) {
    return c.json({ success: false, error: 'Invalid submission signature' }, 403)
  }

  try {
    await c.env.DB.prepare(
      `INSERT INTO leaderboard (player_name, score, team_name) VALUES (?, ?, ?)`
    ).bind(player_name, score, team_name).run()

    return c.json({ success: true, message: 'Score submitted successfully!' })
  } catch (e) {
    return c.json({ success: false, error: 'Database insertion failed' }, 500)
  }
})

// Helper: Web Crypto API for SHA-256
async function generateHash(message: string) {
  const msgUint8 = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export default app
