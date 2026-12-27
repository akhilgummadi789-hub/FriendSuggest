import { useEffect, useState } from "react";
import { getRecommendations } from "../services/api";

function Recommendations({ selectedUsers, setSelectedUsers, refreshKey }) {

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRecommendations(1)
      .then((data) => {
        setUsers(data);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [refreshKey]);

  function handleJoin(user) {
    const alreadySelected = selectedUsers.some(
      (u) => u.id === user.id
    );

    if (alreadySelected) {
      setSelectedUsers(
        selectedUsers.filter((u) => u.id !== user.id)
      );
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  }

  if (loading) {
    return <div className="page">Loading recommendations...</div>;
  }

  return (
    <div className="page">

      <div className="page-header">
        <div>
          <h1>Friend Recommendations</h1>
          <p>Find campus friends to combine grocery and daily-essentials orders.</p>
        </div>
      </div>

      <div className="recommendation-list">

        {users.map((user) => {

          const isSelected = selectedUsers.some(
            (u) => u.id === user.id
          );

          return (
            <div className="recommendation-card" key={user.id}>

              <div className="user-info">
                <div className="user-avatar">
                  {user.name.charAt(0)}
                </div>

                <div>
                  <h2>{user.name}</h2>
                  <p>User ID: {user.id}</p>
                </div>
              </div>

              <div className="mutual-info">
                <h3>
                  {user.mutualCount} Mutual Friends
                </h3>

                <p>
                  {user.mutualFriends.join(", ")}
                </p>
              </div>

              <div className="cart-info">
                <p>Hostel: {user.hostel}</p>

                <p>
                  Cart Value: ₹{user.cartValue}
                </p>
                <p>₹{Math.max(0, user.threshold - user.cartValue)} short of the illustrative ₹{user.threshold} minimum
                </p>

                <span
                  className={
                    user.activeCart
                      ? "status active-status"
                      : "status inactive-status"
                  }
                >
                  {user.activeCart
                    ? "Active Cart"
                    : "No Active Cart"}
                </span>
              </div>

              {user.activeCart ? (
                <button
                  className={
                    isSelected
                      ? "join-btn selected-btn"
                      : "join-btn"
                  }
                  onClick={() => handleJoin(user)}
                >
                  {isSelected ? "Remove" : "Join Cart"}
                </button>
              ) : (
                <button className="join-btn disabled-btn" disabled>
                  Unavailable
                </button>
              )}

            </div>
          );
        })}

      </div>

      <div className="selection-summary">
        <h3>Selected Friends: {selectedUsers.length}</h3>
        <p>
          Select friends with active carts to create a combined order.
        </p>
      </div>

    </div>
  );
}

export default Recommendations;
