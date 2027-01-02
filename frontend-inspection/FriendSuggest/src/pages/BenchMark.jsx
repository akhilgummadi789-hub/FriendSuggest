import { useCallback, useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { getBenchmark } from "../services/api";

function Benchmark() {
  const [datasets, setDatasets] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const result = await getBenchmark(); setDatasets(result); setUpdatedAt(new Date()); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const chartData = datasets.map((item) => ({
    size: item.users.toLocaleString(), naive: item.naive_avg_ms,
    optimized: item.optimized_avg_ms,
    speedup: item.optimized_avg_ms > 0 ? item.naive_avg_ms / item.optimized_avg_ms : 0,
    naiveWork: item.naive_avg_users_examined,
    optimizedWork: item.optimized_avg_entries_examined,
  }));
  const largest = chartData[chartData.length - 1];

  if (loading && datasets.length === 0) return <div className="page">Loading benchmark data…</div>;
  if (error && datasets.length === 0) return <div className="page"><h1>Benchmark</h1><p role="alert">{error}</p><button className="refresh-btn" onClick={load}>Try again</button></div>;

  return <div className="page">
    <div className="page-header">
      <div><h1>Algorithm performance</h1><p>Naive full-graph scan compared with two-hop BFS on the same generated datasets.</p></div>
      <div className="page-actions"><button className="refresh-btn" onClick={load} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh data"}</button></div>
    </div>
    {largest && <div className="dashboard-grid">
      <div className="dashboard-card"><h3>Largest test graph</h3><h2>{largest.size} users</h2><p>Largest generated benchmark dataset</p></div>
      <div className="dashboard-card"><h3>Speedup at largest size</h3><h2>{largest.speedup.toFixed(1)}×</h2><p>Naive average runtime ÷ optimized average runtime</p></div>
    </div>}
    <div className="chart-grid">
      <section className="chart-container"><h2>Execution time</h2><p>Average milliseconds. Lower is better.</p>
        <ResponsiveContainer width="100%" height={300}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)"/><XAxis dataKey="size"/><YAxis/><Tooltip/><Legend/><Bar dataKey="naive" name="Naive (ms)" fill="#a99b83"/><Bar dataKey="optimized" name="Optimized BFS (ms)" fill="#52634e"/></BarChart></ResponsiveContainer>
      </section>
      <section className="chart-container"><h2>Speedup as graph grows</h2><p>How many times faster optimized BFS performed.</p>
        <ResponsiveContainer width="100%" height={300}><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)"/><XAxis dataKey="size"/><YAxis/><Tooltip/><Line type="monotone" dataKey="speedup" name="Speedup (×)" stroke="#52634e" strokeWidth={3} dot={{r:4}}/></LineChart></ResponsiveContainer>
      </section>
    </div>
    <section className="chart-container"><h2>Traversal work</h2><p>Naive users examined versus optimized adjacency entries examined.</p>
      <ResponsiveContainer width="100%" height={300}><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)"/><XAxis dataKey="size"/><YAxis/><Tooltip/><Legend/><Bar dataKey="naiveWork" name="Naive users examined" fill="#a99b83"/><Bar dataKey="optimizedWork" name="Optimized entries examined" fill="#52634e"/></BarChart></ResponsiveContainer>
    </section>
    <section className="chart-container"><h2>Benchmark dataset summary</h2><div className="benchmark-grid">{datasets.map((item)=><div className="benchmark-card" key={item.users}><h3>{item.users.toLocaleString()} users · {item.friendships.toLocaleString()} friendships</h3><h2>{(item.naive_avg_ms/item.optimized_avg_ms).toFixed(1)}× faster</h2><p>Naive: {item.naive_avg_ms.toFixed(3)} ms</p><p>Optimized BFS: {item.optimized_avg_ms.toFixed(3)} ms</p><p>Equivalence check: {item.results_match ? "Passed" : "Failed"}</p></div>)}</div></section>
    <p className="notice">Refresh reloads the benchmark dataset stored by the backend; it does not start a new 500,000-user benchmark run. These are measured benchmark results, not live order activity. The refresh timestamp is {updatedAt ? updatedAt.toLocaleTimeString() : "not available"}.</p>
  </div>;
}
export default Benchmark;
