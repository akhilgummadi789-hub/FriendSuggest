# FriendSuggest

**Algorithm-first social graph recommendations using two-hop BFS and mutual-friend ranking.**

FriendSuggest is a campus-network prototype. Its assessed core is an undirected graph recommendation engine with a naive full-scan baseline, a depth-limited BFS implementation, correctness tests, and repeatable benchmark tooling. The web application is a demonstration layer around that algorithm.

## Assignment requirements covered

- Undirected graph stored as adjacency sets.
- Naive full-graph scan and optimized two-hop traversal.
- Exclude the target user and all existing direct friends.
- Recommend only candidates reachable through at least one mutual friend (exactly distance two).
- Rank by mutual-friend count descending, then user ID ascending.
- Compare both implementations for identical ordered results.
- Benchmark dataset sizes: 1,000/3,000; 10,000/30,000; 50,000/200,000; 100,000/500,000; and 500,000/2,000,000 users/friendships.
- Benchmark 100 randomly selected target users over 5 repetitions per dataset.
- Record latency, work counters, unique candidate counts, peak additional Python memory, and result equivalence.

## Algorithm

### Naive baseline

For every user in the graph:
1. Skip the target user and the target's direct friends.
2. Intersect the target's friend set with the candidate's friend set.
3. Keep candidates with at least one mutual friend.
4. Sort by mutual-friend count descending and user ID ascending.

This is intentionally simple and serves as the correctness baseline. It examines all (V) users, even when only a small part of the graph is relevant.

### Optimized implementation

The optimized implementation uses a queue-based BFS limited to two hops:
1. Initialize the queue with each direct friend at depth 1.
2. For each depth-1 vertex, inspect its adjacency list.
3. Exclude the target and every direct friend.
4. Increment the candidate's count each time that candidate is encountered through a direct friend. This count is the number of mutual friends.
5. Do not expand depth-2 candidates.
6. Sort by count descending, then user ID ascending.

The same candidate can be encountered through multiple direct friends. Those repeated encounters are intentional: they accumulate the mutual-friend score. The algorithm does not need to explore beyond depth two.

### Complexity

Let (V) be the number of users, (d(t)) the target's degree, (d(u)) the degree of a direct friend (u), and (C) the number of unique candidates discovered.

- **Naive:** scans all (V) users and performs a set intersection for each eligible user; the work depends on the sizes of the sets being intersected, followed by (O(C\log C)) ranking.
- **Optimized:** (O(\sum_{u\in N(t)} d(u) + C\log C)) time, where (N(t)) is the target's direct-neighbour set. It inspects only adjacency entries belonging to direct friends, then sorts the discovered candidates.
- **Optimized auxiliary space:** (O(C + d(t) + Q)), where (Q) is the number of depth-2 queue entries generated. The graph itself is stored separately as adjacency sets.

The optimized method is especially effective when the target's two-hop neighbourhood is much smaller than the full graph. A high-degree target or high-degree direct friends can still produce substantial work; BFS does not make every graph query constant-time.

## Benchmark methodology

Run the benchmark from the `backend` directory:

```bash
python run_all_benchmarks.py
```

The script builds one graph per dataset, samples 100 target users (or all users if the graph is smaller), and repeats the same target sample five times. Each timing trial collects its operation counters in the same call, avoiding extra untimed full-graph scans. Peak additional memory is measured separately with `tracemalloc` on the first sampled target for each algorithm; latency measurements are not run under memory tracing. Results are written to `backend/benchmark_results.json`.

### Graph model

The current generator creates multiple disconnected communities. Every community is internally connected by a ring, then receives additional edges selected with a fixed Zipf-like rank bias. This creates many low-degree vertices and a smaller number of hubs while ensuring there are no edges between communities. The generator uses a fixed seed so runs are reproducible.

This is a synthetic workload, not a claim that it perfectly reproduces a real campus social network. The fixed seed and graph model should be disclosed when presenting results.

### Important benchmark status

The committed `backend/benchmark_results.json` was produced by an earlier uniform-random graph generator. Those numbers are retained as historical output but **must not be presented as results from the current community-and-hub generator**. Regenerate the JSON using the command above before submitting final performance claims. The full current-generator benchmark is running in GitHub Actions; do not present final performance claims until that run completes and publishes the new JSON.

Metric definitions:
- **Users examined:** number of graph vertices visited by the naive full scan.
- **Adjacency entries examined / friendship traversals:** number of adjacency entries inspected by the optimized two-hop traversal.
- **Friendship checks (naive):** estimated set-intersection probes, using the smaller set size for each eligible candidate.
- **Unique candidates:** distinct non-friend candidates with at least one mutual friend.
- **Peak additional Python memory:** tracemalloc peak during one representative sampled-target call per algorithm and dataset; it excludes the already-built graph and is not total process memory. This memory sample is separate from the repeated latency trials.
- **Results match:** whether both implementations return identical ordered `(user_id, mutual_count)` pairs.

## Tests

From the repository root:

```bash
python -m pytest -q
```

The tests cover algorithm equivalence, mutual-friend counting, exclusion of the target and direct friends, deterministic tie-breaking, two-hop boundary enforcement, and isolated targets.

GitHub Actions runs backend tests and a frontend production build on pushes and pull requests.

## Run locally

Requirements: Python 3.10+ and Node.js/npm.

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

The API is then available at `http://127.0.0.1:8000`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

### Frontend

```bash
cd frontend-inspection/FriendSuggest
npm install
```

Create `.env.local` with the API URL and, if using the hosted authentication flow, the Neon Auth URL:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_NEON_AUTH_URL=https://YOUR-NEON-AUTH-INSTANCE/neondb/auth
```

Then run:

```bash
npm run dev
```

## Demo and deployment

- **Preview frontend:** https://vercel.com/avengers-bac1/friend-suggest
- **Test API:** https://friendsuggest-auth-test.onrender.com/
- **API docs:** https://friendsuggest-auth-test.onrender.com/docs
- **Pull request:** https://github.com/akhilgummadi789-hub/FriendSuggest/pull/6

The hosted preview and API are test environments. The assignment-facing frontend now opens directly to a public algorithm explorer; no sign-in is required to try the seeded demo graph. The backend exposes `GET /demo/users` and `GET /demo/recommendations/{user_id}` for this walkthrough. These endpoints use a separate deterministic synthetic graph (including an isolated user), never the persisted campus-user graph. In the demo graph, target user 1 has direct friends 2 and 3; users 4, 5, and 6 each share both as mutual friends, so the expected ranking is `(4, 2), (5, 2), (6, 2)`. User 7 is isolated and receives no recommendations. The older authenticated campus-commerce flows remain in the repository but are not part of the assignment demo. No real retailer, payment, inventory, or delivery service is connected.

## Suggested evaluator walkthrough

1. Explain the undirected adjacency-set graph and the two-hop recommendation definition.
2. Show a small graph and manually identify the target's direct friends, eligible candidates, mutual-friend counts, and tie-break order.
3. Compare the naive full scan with the depth-limited BFS implementation.
4. Run the automated tests and show the two-hop boundary and isolated-user cases.
5. Regenerate the five benchmark datasets and discuss latency, examined work, memory measurement limits, and identical rankings.
6. Open the deployed preview, select a target user, and inspect the ranked candidates. The demo calls the same optimized BFS implementation used by the authenticated API.
