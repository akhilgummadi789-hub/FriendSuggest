
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import { getBenchmark } from "../services/api";

function Benchmark() {
  const [datasets, setDatasets] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getBenchmark()
      .then((data) => setDatasets(data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <div className="page">Benchmark error: {error}</div>;
  }

  if (datasets.length === 0) {
    return <div className="page">Loading benchmark...</div>;
  }

  const chartData = datasets.map((item) => ({
    size: item.users.toLocaleString(),
    naive: item.naive_avg_ms,
    optimized: item.optimized_avg_ms,
  }));

  const workData = datasets.map((item) => ({
    size: item.users.toLocaleString(),
    naive: item.naive_avg_users_examined,
    optimized: item.optimized_avg_entries_examined,
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Algorithm Benchmark</h1>
          <p>Performance comparison across five graph sizes.</p>
        </div>
      </div>

      <div className="chart-container">
        <h2>Execution Time Comparison</h2>
        <p>Average execution time across benchmark runs (ms).</p>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="size" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="naive" name="Naive" fill="#9471ef" />
            <Bar dataKey="optimized" name="Optimized" fill="#20b8c5" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-container">
        <h2>Work Comparison</h2>
        <p>Naive users scanned versus optimized adjacency entries examined.</p>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={workData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="size" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="naive" name="Naive users examined" fill="#9471ef" />
            <Bar dataKey="optimized" name="Optimized entries examined" fill="#20b8c5" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-container">
        <h2>Benchmark Results</h2>
        <div className="benchmark-grid">
          {datasets.map((item) => (
            <div className="benchmark-card" key={item.users}>
              <h3>{item.users.toLocaleString()} Users</h3>
              <p>Friendships: {item.friendships.toLocaleString()}</p>
              <p>Naive: {item.naive_avg_ms.toFixed(3)} ms</p>
              <p>Optimized: {item.optimized_avg_ms.toFixed(3)} ms</p>
              <p>Results match: {item.results_match ? "Yes" : "No"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Benchmark;
