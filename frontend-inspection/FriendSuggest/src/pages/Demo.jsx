import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function Demo() {
  const [users, setUsers] = useState([]);
  const [target, setTarget] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/demo/users`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the demo graph.");
        return response.json();
      })
      .then((data) => {
        setUsers(data.users);
        if (data.users.length) setTarget(String(data.users[0]));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingUsers(false));
  }, []);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setLoadingResults(true);
    setError("");
    fetch(`${API_URL}/demo/recommendations/${target}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Recommendation request failed.");
        return data;
      })
      .then((data) => { if (!cancelled) setRecommendations(data.recommendations); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoadingResults(false); });
    return () => { cancelled = true; };
  }, [target]);

  return (
    <div className="demo-shell">
      <header className="demo-header">
        <div>
          <div className="demo-eyebrow">ALGORITHM-FIRST SOCIAL GRAPH</div>
          <h1>FriendSuggest</h1>
          <p>Discover people two connections away, ranked by shared friends.</p>
        </div>
        <span className="demo-pill">Live algorithm demo · No sign-in</span>
      </header>

      <section className="demo-explainer">
        <div><strong>01 · Start at a user</strong><span>Choose a node in the graph.</span></div>
        <div><strong>02 · Explore two hops</strong><span>Traverse direct friends and their friends only.</span></div>
        <div><strong>03 · Rank candidates</strong><span>More mutual friends first; user ID breaks ties.</span></div>
      </section>

      <section className="demo-panel">
        <div className="demo-panel-heading">
          <div><h2>Recommendation explorer</h2><p>Results are computed by the backend's BFS implementation.</p></div>
          <label className="demo-select-label">Target user
            <select value={target} onChange={(event) => setTarget(event.target.value)} disabled={loadingUsers || !users.length}>
              {users.map((id) => <option key={id} value={id}>User {id}</option>)}
            </select>
          </label>
        </div>

        {loadingUsers ? <p>Loading graph users…</p> : null}
        {error ? <p className="demo-error" role="alert">{error}</p> : null}
        {loadingResults ? <p>Running two-hop BFS…</p> : null}
        {!loadingResults && !error && recommendations.length === 0 && target ? (
          <div className="demo-empty"><h3>No eligible recommendations</h3><p>This user has no non-friend candidates reachable through a mutual friend.</p></div>
        ) : null}
        {!loadingResults && recommendations.length > 0 ? (
          <div className="demo-results">
            <div className="demo-result-head"><span>Candidate</span><span>Mutual friends</span><span>Rank</span></div>
            {recommendations.map((item, index) => (
              <div className="demo-result-row" key={item.user_id}>
                <div className="demo-person"><span className="demo-avatar">{String(item.user_id).slice(0, 1)}</span><strong>User {item.user_id}</strong></div>
                <strong>{item.mutual_count}</strong>
                <span className="demo-rank">#{index + 1}</span>
              </div>
            ))}
          </div>
        ) : null}
        <p className="demo-footnote">Direct friends and the target are excluded. Only candidates with at least one mutual friend are returned.</p>
      </section>

      <section className="demo-details">
        <h2>Ranking rule</h2>
        <code>sort by mutual_count DESC, user_id ASC</code>
        <p>The naive full-scan baseline and optimized BFS implementation are tested for identical ordered results. Benchmark results are documented separately in the repository.</p>
        <a href="https://github.com/akhilgummadi789-hub/FriendSuggest" target="_blank" rel="noreferrer">View source code on GitHub ↗</a>
      </section>
    </div>
  );
}
