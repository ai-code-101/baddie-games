# Buddy Games · BNI Achievers

Scoreboard web app for the BNI Achievers buddy meet-up (Oct ’26 – Mar ’27 buddy list).
The 25 buddy pairs from the list are the 25 teams.

## Run it

```bash
npm install
cp .env.example .env   # then fill in MONGODB_URI and SESSION_SECRET
npm run dev            # http://localhost:3000
```

Teams and settings are created in MongoDB automatically on first request.
In MongoDB Atlas, make sure **Network Access** allows the machine or host running the app.

## Pages

| Route          | Who            | What                                                                 |
| -------------- | -------------- | -------------------------------------------------------------------- |
| `/`            | Everyone       | Sign in: pick your name, then type your **buddy’s name** as password |
| `/play`        | Signed-in buddy| Your pair’s score and rank, name your team, rate other pairs        |
| `/leaderboard` | Public         | Live standings (refreshes every few seconds), good for the projector |
| `/admin`       | Host           | Check people in, open/close voting rounds, give bonus points         |

The buddy-name password ignores case, punctuation, word order, titles (Dr, DJ) and middle names,
but needs at least two of the buddy’s names.

## Scoring

| Source     | How it’s scored                                                              | Max  |
| ---------- | ---------------------------------------------------------------------------- | ---- |
| Attendance | 50 points per buddy the host checks in                                       | 100  |
| Idea pitch | Every other pair rates 1–5. Points = average rating × 20                     | 100  |
| Gifting    | Every other pair rates 1–5. Points = average rating × 20                     | 100  |
| Bonus      | Host adds or deducts points with a reason (undoable)                         | —    |

- Each pair has **one shared ballot**: either buddy can rate, the latest rating counts.
- Pairs can’t rate themselves, and can only rate while the host has that round open.
- Using the average (not the sum) means a pair isn’t penalised if some pairs forget to vote.
- Equal totals share a rank.

Constants live in `lib/scoring.ts`; the roster lives in `lib/roster.ts`.

## Code map

- `lib/roster.ts`: buddy list, member ids, buddy-name matching
- `lib/data.ts`: MongoDB reads and writes, score computation
- `lib/session.ts`: signed cookie sessions for players and the host
- `app/api/*`: JSON endpoints used by the pages
- `app/play`, `app/leaderboard`, `app/admin`: the three screens
