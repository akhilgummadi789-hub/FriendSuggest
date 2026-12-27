import { useEffect, useState } from "react";
import { getUsers } from "../services/api";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getUsers()
      .then((users) => { if (active) setUser(users.find((item) => item.id === 1) || null); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  if (error) return <div className="page"><h1>Dashboard</h1><p role="alert">{error}</p><button className="join-btn" onClick={() => window.location.reload()}>Retry</button></div>;
  if (!user) return <p className="page" aria-live="polite">Loading dashboard...</p>;

  const remaining = Math.max(0, user.threshold - user.cartValue);
  const progress = Math.min(100, (user.cartValue / user.threshold) * 100);

  return (
    <div className="page">
      <div className="page-header"><div><h1>Dashboard</h1><p>Welcome back, {user.name}!</p></div></div>
      <div className="dashboard-grid">
        <div className="dashboard-card"><h3>Current User</h3><h2>{user.name}</h2><p>User ID: {user.id}</p></div>
        <div className="dashboard-card"><h3>Hostel Information</h3><h2>{user.hostel}</h2><p>Campus Residence</p></div>
        <div className="dashboard-card"><h3>Current Cart Value</h3><h2>₹{user.cartValue}</h2><p>Illustrative grocery and daily-essentials basket</p></div>
        <div className="dashboard-card"><h3>Example Minimum</h3><h2>₹{user.threshold}</h2><p>Illustrative minimum; actual fees vary by platform and location</p></div>
      </div>
      <div className="delivery-card">
        <h2>Cart Progress</h2>
        <div className="progress-info"><span>Current: ₹{user.cartValue}</span><span>Target: ₹{user.threshold}</span></div>
        <div className="progress-bar"><div className="progress-fill" role="progressbar"
          aria-valuenow={Math.round(progress)} aria-valuemin="0" aria-valuemax="100"
          style={{ width: `${progress}%` }} /></div>
        <h3>{remaining === 0
          ? "You reached the illustrative minimum!"
          : `Your cart is ₹${remaining} short of the example ₹${user.threshold} minimum. Combine with a campus friend to reach it.`}</h3>
      </div>
    </div>
  );
}

export default Dashboard;
