# FriendSuggest

**Discover campus connections through mutual friends and coordinate simulated group orders.**

FriendSuggest is a campus-focused prototype with:
- A two-hop social-graph recommendation engine that ranks candidates by mutual friends.
- A simulated co-order flow that demonstrates how small baskets can be combined.
- Managed email/password authentication, email OTP verification, and invitation-code-gated campus profiles.

> **Prototype scope:** Orders are simulated. The app does not connect to a retailer, payment processor, inventory system, or delivery service. Cart values and thresholds are illustrative demo data.

## Preview and API

- Frontend preview: https://friend-suggest-git-feat-neon-auth-foundation-avengers-bac1.vercel.app/
- Test API: https://friendsuggest-auth-test.onrender.com/
- API docs: https://friendsuggest-auth-test.onrender.com/docs
- Pull request: https://github.com/akhilgummadi789-hub/FriendSuggest/pull/6

The preview uses an isolated Neon Auth configuration and test database. It is not the production deployment.

## Features

- **Authentication:** email/password sign-up and sign-in using Neon Managed Auth; email OTP verification is required for new accounts.
- **Campus onboarding:** verified accounts must provide a valid invitation code before accessing protected campus features.
- **Recommendations:** second-degree candidates ranked by mutual-friend count, with mutual connections displayed.
- **Split & Connect:** select sample carts and complete a simulated co-order.
- **Benchmark:** compare prepared naive and optimized recommendation datasets.

The demo includes seeded campus users and illustrative cart data. User account identity is mapped to an application profile after invitation-code validation.

## Recommendation logic

Friendships form an undirected graph. For a signed-in user, the optimized recommender:
1. Visits each direct friend.
2. Visits each direct friend's neighbors.
3. Excludes the signed-in user and existing direct friends.
4. Counts mutual friends for each remaining candidate.
5. Sorts by mutual-friend count descending, then user ID ascending.

This is a two-hop recommendation, not a claim that every recommended person is a verified friend or that the graph captures all campus relationships.

## Architecture

- **Frontend:** React, Vite, Recharts, lucide-react, Neon Auth client.
- **Backend:** FastAPI, Pydantic, PyJWT.
- **Database:** Neon PostgreSQL in hosted environments; SQLite is available for local development.
- **Authentication:** Neon Managed Auth (Better Auth) issuing JWTs; backend verifies signatures against the branch JWKS.
- **Hosting:** Vercel frontend and Render API.

Protected API routes validate a bearer JWT and map its subject to an application account. The admin-only `POST /admin/invitations` endpoint additionally requires the `ADMIN_INVITE_SECRET` environment variable in the `X-Admin-Secret` request header; it returns a raw one-time code once, while only its SHA-256 hash is stored. The `/me/profile` onboarding endpoint requires a valid invitation code. Do not expose auth tokens, database URLs, or invitation codes in source control or public logs.

## Local development

### Requirements

- Python 3.10+
- Node.js and npm

### Backend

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

Set `ADMIN_INVITE_SECRET` to a long random secret on the backend before using the admin invitation endpoint. Keep it private and never commit it. To issue a code, send `POST /admin/invitations` with the `X-Admin-Secret` header; copy the returned code immediately because it cannot be retrieved later. The API uses SQLite by default for local development. Set `DATABASE_URL` to use PostgreSQL. To exercise authenticated routes locally, configure `NEON_AUTH_BASE_URL` and `NEON_AUTH_JWKS_URL` for a dedicated Neon Auth branch.

### Frontend

```bash
cd frontend-inspection/FriendSuggest
npm install
```

Create `.env.local` with the appropriate development endpoints:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_NEON_AUTH_URL=https://YOUR-NEON-AUTH-INSTANCE/neondb/auth
```

Then run:

```bash
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). Add local and deployed preview origins to the Neon Auth trusted origins and backend CORS allowlist as appropriate.

## API reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/` | Public | API health |
| GET | `/benchmark` | Public | Prepared benchmark datasets |
| GET | `/me` | Authenticated + onboarded | Current application profile |
| POST | `/me/profile` | Authenticated | Create profile using invitation code |
| POST | `/admin/invitations` | Admin secret required | Issue a one-time invitation code |
| GET | `/users` | Authenticated + onboarded | List campus user IDs |
| GET | `/users/me/friends` | Authenticated + onboarded | Current user's direct friends |
| GET | `/recommendations/me` | Authenticated + onboarded | Two-hop recommendations |
| POST | `/coorders/complete` | Authenticated + onboarded | Record a simulated co-order |

Protected routes require `Authorization: Bearer <Neon Auth JWT>`. The backend validates the token signature using the configured JWKS endpoint and checks its issuer and required claims.

## Tests

Run backend tests from the repository root:

```bash
python -m pytest -q
```

The benchmark screen visualizes prepared data in `backend/benchmark_results.json`; it is not live production telemetry. Execution times depend on the machine and benchmark setup.

## Security and demo limitations

- Use separate Neon branches, database roles, and environment variables for test and production.
- Never commit credentials, JWTs, OTPs, or invitation codes.
- Invitation codes gate campus profile creation; distribute them only to intended participants.
- Co-order completion is simulated. It is not a retailer order, payment, delivery booking, or independently verified transaction.
- Sample profiles and cart values are illustrative.
- Before real-world launch, add operational monitoring, abuse controls, privacy review, account recovery review, and a persisted order model with clear business rules.

## Suggested evaluator walkthrough

1. Create an account and complete email OTP verification.
2. Complete campus onboarding with an issued invitation code.
3. Open Recommendations and explain the two-hop mutual-friend ranking.
4. Demonstrate the sample cart combination and clearly state that the order is simulated.
5. Open Benchmark and explain the naive-versus-optimized comparison.
