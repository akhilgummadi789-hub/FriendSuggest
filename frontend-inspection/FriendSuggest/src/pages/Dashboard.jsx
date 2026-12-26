import { useEffect, useState } from "react";
import { getUsers } from "../services/api";

function Dashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUsers().then((users) => {
      setUser(users.find((u) => u.id === 1));
    });
  }, []);

  if (!user) {
    return <p>Loading dashboard...</p>;
  }

  const remaining = Math.max(
    0,
    user.threshold - user.cartValue
  );

  return (
    <div className="page">

      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user.name}!</p>
        </div>
      </div>

      <div className="dashboard-grid">

        <div className="dashboard-card">
          <h3>Current User</h3>
          <h2>{user.name}</h2>
          <p>User ID: {user.id}</p>
        </div>

        <div className="dashboard-card">
          <h3>Hostel Information</h3>
          <h2>{user.hostel}</h2>
          <p>Campus Residence</p>
        </div>

        <div className="dashboard-card">
          <h3>Current Cart Value</h3>
          <h2>₹{user.cartValue}</h2>
          <p>Your current shopping cart</p>
        </div>

        <div className="dashboard-card">
          <h3>Free Delivery Threshold</h3>
          <h2>₹{user.threshold}</h2>
          <p>Minimum order value</p>
        </div>

      </div>

      <div className="delivery-card">
        <h2>Free Delivery Progress</h2>

        <div className="progress-info">
          <span>Current: ₹{user.cartValue}</span>
          <span>Target: ₹{user.threshold}</span>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(
                100,
                (user.cartValue / user.threshold) * 100
              )}%`
            }}
          ></div>
        </div>

        <h3>
          {remaining === 0
            ? "You reached the free delivery threshold!"
            : `Add ₹${remaining} more to get free delivery`}
        </h3>

      </div>

    </div>
  );
}

export default Dashboard;
