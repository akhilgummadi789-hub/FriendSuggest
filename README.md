# FriendSuggest

**Turn small campus baskets into shared orders—and discover people through your existing social graph.**

FriendSuggest is a campus-focused prototype that combines two ideas:
1. A social-graph recommendation engine that suggests people reachable through mutual friends.
2. A simulated group-order flow that demonstrates how students can pool small baskets to reach an illustrative delivery minimum.

> **Prototype scope:** Orders are simulated. FriendSuggest does not connect to Blinkit, Zepto, a payment processor, or a retailer. The ₹199 minimum and cart values are illustrative demo data, not a claim about any retailer's current policy. Actual minimums, fees, and availability vary by platform and location.

## Live demo

- Frontend: https://friend-suggest-psi.vercel.app/
- Backend API: https://friendsuggest-api.onrender.com/
- Interactive API docs: https://friendsuggest-api.onrender.com/docs

## What the app demonstrates

- **Dashboard:** campus basket overview and illustrative minimum progress.
- **Recommendations:** second-degree candidates ranked by the number of mutual friends, with the mutual connections shown.
- **Split & Connect:** select eligible sample carts, calculate the combined basket, and complete a simulated co-order.
- **Benchmark:** compare the naive and optimized recommendation approaches across prepared graph sizes.

The current demo uses six seeded users. The signed-in user is represented by sample user ID `1`; authentication and user-managed profiles are not part of this prototype.

## Recommendation logic

Friendships form an undirected graph. For a target user, the optimized recommender:

1. Visits each direct friend.
2. Visits each direct friend's neighbors (two-hop traversal).
3. Excludes the target user and all existing direct friends.
4. Counts how many distinct mutual-friend paths lead to each remaining candidate.
5. Sorts by mutual-friend count descending, then user ID ascending.

This is a **two-hop recommendation**, not a claim that every recommended person is a verified friend or that the graph captures all campus relationships.

For a target user with degree (d), the traversal work is proportional to the adjacency entries visited from their direct friends (approximately the sum of their friends' degrees), followed by sorting the unique candidates. This is generally more targeted than scanning every user in the graph.

## Architecture

- **Frontend:** React, Vite, Recharts, and lucide-react.
- **Backend:** FastAPI and Pydantic.
- **Persistence:** PostgreSQL when `DATABASE_URL` is configured; SQLite for local development.
- **Hosting:** Vercel frontend, Render API, Neon PostgreSQL.

The backend loads users and friendship edges from the database into an in-memory graph at startup. A successful simulated co-order writes the friendship to the database before updating the in-memory graph.

## Local development

### Requirements

- Python 3.10+
- Node.js and npm

### 1. Start the API

From the repository root:

```bash
python -m venv backend/.venv
# Windows PowerShell:
backend/.venv/Scripts/Activate.ps1
# macOS/Linux:
# source backend/.venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --app-dir backend
```

The local API uses SQLite by default and creates `backend/friendsuggest.db`. To use PostgreSQL, set `DATABASE_URL` in your environment before starting the API.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend-inspection/FriendSuggest
npm install
```

Create `.env.local` if you want to point the frontend at a non-default API:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Then run:

```bash
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173).

### 3. Production configuration

The deployed frontend needs `VITE_API_URL=https://friendsuggest-api.onrender.com` in its Vercel Production environment. The Render API needs `DATABASE_URL` configured with a least-privilege application database role. Never commit database credentials or place them in frontend environment variables.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API health response |
| GET | `/users` | List user IDs |
| GET | `/users/{user_id}/friends` | List a user's direct friends |
| GET | `/recommendations/{user_id}` | Ranked two-hop recommendations and mutual friends |
| POST | `/coorders/complete` | Record a simulated co-order friendship |
| GET | `/benchmark` | Return prepared benchmark datasets |

Example recommendation request:

```bash
curl http://127.0.0.1:8000/recommendations/1
```

Example co-order request (simulation only):

```bash
curl -X POST http://127.0.0.1:8000/coorders/complete \
  -H "Content-Type: application/json" \
  -d '{"user_a":1,"user_b":4,"order_id":"DEMO-ORDER-001"}'
```

A co-order request currently records a friendship edge; it is not a retailer order, payment, delivery booking, or independently verified transaction. Do not send production requests merely to test the API, because successful requests change the persistent social graph.

## Testing and benchmark interpretation

Backend tests are located in `backend/tests`. Run them from the repository root:

```bash
python -m pytest -q
```

The benchmark screen visualizes prepared results in `backend/benchmark_results.json`; it is a reproducible comparison dataset, not live production telemetry. Reported execution times depend on the machine and benchmark setup. The optimized algorithm's correctness should be checked against the naive implementation for each generated dataset.

## Current limitations

- No authentication, authorization, or account recovery.
- Sample profiles, cart amounts, and active-cart availability are static frontend demo data.
- Co-order completion is simulated; there is no retailer, payment, inventory, or delivery integration.
- The API currently treats a successful co-order submission as the event that creates a friendship. The `order_id` is returned for traceability but is not backed by a persisted order ledger or idempotency constraint.
- The backend graph is loaded at process startup. If multiple API instances are introduced, graph refresh/consistency needs a deliberate strategy.
- The app is a prototype, not a production marketplace. Add authentication, authorization, order persistence/idempotency, validation, observability, and privacy controls before real users or real transactions.

## Suggested demo walkthrough

1. Open the Dashboard and explain the illustrative basket threshold.
2. Open Recommendations and explain why candidates are second-degree connections.
3. Point out the mutual-friend count and names that justify the ranking.
4. Select an active sample cart and open Split & Connect.
5. Explain how the combined basket changes the threshold progress.
6. Complete the simulated co-order only when you intend to demonstrate a real graph update in the demo database.
7. Open Benchmark and explain both execution time and traversal-work comparisons.

## Repository layout

```text
backend/
  app/                 FastAPI routes and graph algorithms
  database.py          PostgreSQL / SQLite persistence
  tests/               Backend tests
  benchmark_results.json
frontend-inspection/
  FriendSuggest/       React + Vite frontend
```
