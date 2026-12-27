import { useEffect, useState } from "react";
import { getRecommendations } from "../services/api";

function Recommendations({ selectedUsers, setSelectedUsers, refreshKey }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
  let active = true;

  getRecommendations()
    .then((data) => {
      if (active) {
        setUsers(data);
        setError("");
      }
    })
    .catch((err) => {
      if (active) {
        setError(err.message);
      }
    })
    .finally(() => {
      if (active) {
        setLoading(false);
      }
    });

  return () => {
    active = false;
  };
}, [refreshKey]);

  function handleJoin(user) {
    setSelectedUsers((previous) => previous.some((item) => item.id === user.id)
      ? previous.filter((item) => item.id !== user.id)
      : [...previous, user]);
  }

  if (loading) return <div className="page" aria-live="polite">Loading recommendations...</div>;
  if (error) return <div className="page"><h1>Friend Recommendations</h1><p role="alert">{error}</p><button className="join-btn" onClick={() => window.location.reload()}>Retry</button></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div><h1>Friend Recommendations</h1><p>Find campus friends to combine grocery and daily-essentials orders.</p></div>
      </div>
      {users.length === 0 ? (
        <div className="empty-message"><h2>You are among the first students here!</h2><p>There are no other registered student profiles to discover yet. Invite a classmate to join FriendSuggest; recommendations will appear as more students sign up.</p></div>
      ) : (
        <div className="recommendation-list">
          {users.map((user) => {
            const isSelected = selectedUsers.some((item) => item.id === user.id);
            return (
              <div className="recommendation-card" key={user.id}>
                <div className="user-info">
                  <div className="user-avatar">{user.name.charAt(0)}</div>
                  <div><h2>{user.name}</h2><p>User ID: {user.id}</p></div>
                </div>
                <div className="mutual-info">
                  {user.recommendationType === "new_student" ? <><h3>New student to discover</h3><p>No mutual connections yet</p></> : <><h3>{user.mutualCount} Mutual Friends</h3><p>{user.mutualFriends.join(", ")}</p></>}
                </div>
                {user.recommendationType === "new_student" ? (
                  <p className="cart-info">This student has joined FriendSuggest. Their cart and profile details are not available yet.</p>
                ) : (
                  <div className="cart-info">
                    <p>Hostel: {user.hostel}</p>
                    <p>Cart Value: ₹{user.cartValue}</p>
                    <p>₹{Math.max(0, user.threshold - user.cartValue)} short of the illustrative ₹{user.threshold} minimum</p>
                    <span className={user.activeCart ? "status active-status" : "status inactive-status"}>
                      {user.activeCart ? "Active Cart" : "No Active Cart"}
                    </span>
                  </div>
                )}
                {user.recommendationType === "new_student" ? <span className="status inactive-status">Connection requests coming soon</span> : user.activeCart ? (
                  <button className={isSelected ? "join-btn selected-btn" : "join-btn"}
                    onClick={() => handleJoin(user)}>{isSelected ? "Remove" : "Join Cart"}</button>
                ) : <button className="join-btn disabled-btn" disabled>Unavailable</button>}
              </div>
            );
          })}
        </div>
      )}
      <div className="selection-summary">
        <h3>Selected Friends: {selectedUsers.length}</h3>
        <p>Select active carts, then complete the simulated group order once the combined basket reaches the illustrative minimum.</p>
      </div>
    </div>
  );
}

export default Recommendations;
