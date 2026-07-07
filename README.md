# 🏆 Cloudflare D1 Game Leaderboard (Serverless)

A blazing-fast, zero-maintenance, and practically free global leaderboard template for HTML5/Web games using Cloudflare Workers and D1 (Serverless SQLite).

## 🌟 Production Success Story

This architecture was built and battle-tested for our global football simulation game, **[38-0 League](https://38-0.one/)**. 

Traditional databases like Redis or AWS RDS were too expensive for a free-to-play indie web game. By utilizing Cloudflare D1 at the edge, **[38-0.one](https://38-0.one/)** manages thousands of concurrent score submissions with near-zero latency, ensuring players can instantly see their ranking after finishing a sandbox season.

If you are looking for a fast, no-nonsense football manager experience, try our **[Sandbox Football Simulator](https://38-0.one/)** to see this leaderboard architecture in action.

## 🚀 Features
- **Edge Computing**: Runs on Cloudflare Workers close to the user (Low latency worldwide).
- **Serverless Database**: Uses Cloudflare D1 (SQLite) with a generous free tier (100k writes/day).
- **Hono.js API**: Ultra-fast routing framework designed for the Edge.
- **Anti-Spam Hash**: Basic HMAC-like verification to prevent simple POST spoofing from browser DevTools.

## 🛠️ How to Setup

### 1. Install & Authenticate
```bash
npm install
npx wrangler login
```

### 2. Create your D1 Database
```bash
npx wrangler d1 create game_leaderboard
```
*Copy the `database_id` from the terminal output and paste it into `wrangler.toml`.*

### 3. Initialize the Database Schema
**Local Development:**
```bash
npm run db:init
```
**Production:**
```bash
npx wrangler d1 execute game_leaderboard --remote --file=./schema.sql
```

### 4. Set Production Secret
To prevent fake score submissions, set a strong secret key:
```bash
npx wrangler secret put GAME_SECRET_KEY
```

### 5. Deploy
```bash
npm run deploy
```

## 🎮 Frontend Integration (Client-side)

When submitting a score from your game frontend, you must hash the payload using the same secret key. Here is a simple example using Web Crypto API:

```javascript
async function submitScore(playerName, score, teamName) {
  const secret = 'your_secret_key_here'; // Ideally injected via env or obfuscated
  const message = `${playerName}${score}${teamName}${secret}`;
  
  // Generate SHA-256 hash
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  await fetch('https://your-worker.workers.dev/api/score', {
    method: 'POST',
    body: JSON.stringify({
      player_name: playerName,
      score: score,
      team_name: teamName,
      hash: hash
    })
  });
}
```

## 📄 License
MIT
