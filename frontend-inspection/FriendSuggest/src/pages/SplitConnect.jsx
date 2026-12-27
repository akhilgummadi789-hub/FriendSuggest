import { useEffect, useState } from "react";
import { getUsers, completeCoOrder } from "../services/api";

function SplitConnect({
  selectedUsers,
  setSelectedUsers,
  onOrderComplete
}) {

  const [currentUser, setCurrentUser] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getUsers().then((users) => {
      setCurrentUser(users.find((u) => u.id === 1));
    });
  }, []);

  if (!currentUser) {
    return <div className="page">Loading...</div>;
  }

  const combinedValue =
    currentUser.cartValue +
    selectedUsers.reduce(
      (total, user) => total + user.cartValue,
      0
    );

  const totalMembers = selectedUsers.length + 1;

  async function handleCompleteOrder() {

    if (selectedUsers.length === 0) {
      setMessage("Please select at least one friend.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const selectedUserIds = selectedUsers.map(
        (user) => user.id
      );

      const result = await completeCoOrder(
        currentUser.id,
        selectedUserIds
      );

      if (result.success) {

        setMessage("Order completed successfully!");

        setSelectedUsers([]);

        if (onOrderComplete) {
          onOrderComplete();
        }

      } else {
        setMessage("Order could not be completed.");
      }

    } catch (error) {
      setMessage("Something went wrong. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">

      <div className="page-header">
        <div>
          <h1>Split & Connect</h1>
          <p>Pool small campus baskets to reach the illustrative ₹{currentUser.threshold} minimum together.</p>
        </div>
      </div>

      <div className="split-card">

        <h2>Group Order Details</h2>

        <div className="member-card">
          <div>
            <h3>{currentUser.name} (You)</h3>
            <p>{currentUser.hostel}</p>
          </div>

          <h3>₹{currentUser.cartValue}</h3>
        </div>

        {selectedUsers.length === 0 ? (
          <p className="empty-message">
            No friends selected yet. Go to Recommendations
            and join a friend's cart.
          </p>
        ) : (
          selectedUsers.map((user) => (
            <div className="member-card" key={user.id}>
              <div>
                <h3>{user.name}</h3>
                <p>{user.hostel}</p>
              </div>

              <h3>₹{user.cartValue}</h3>
            </div>
          ))
        )}

        <div className="order-summary">

          <div>
            <span>Illustrative Minimum</span>
            <strong>₹{currentUser.threshold}</strong>
          </div>

          <div>
            <span>Total Members</span>
            <strong>{totalMembers}</strong>
          </div>

          <div>
            <span>Combined Cart Value</span>
            <strong>₹{combinedValue}</strong>
          </div>

        </div>

        <p className="order-message">
          {combinedValue >= currentUser.threshold
            ? "Combined basket reaches the illustrative minimum."
            : `Add ₹${currentUser.threshold - combinedValue} more to reach the illustrative minimum.`}
        </p>

        <button
          className="complete-btn"
          onClick={handleCompleteOrder}
          disabled={loading || selectedUsers.length === 0}
        >
          {loading ? "Processing..." : "Complete Group Order"}
        </button>

        {message && (
          <p className="order-message">{message}</p>
        )}

      </div>

    </div>
  );
}

export default SplitConnect;
