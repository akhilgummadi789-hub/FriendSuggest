import { useEffect, useState } from "react";
import { getUsers, completeCoOrder } from "../services/api";

function SplitConnect({ selectedUsers, setSelectedUsers, onOrderComplete }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    getUsers()
      .then((users) => {
        if (active) setCurrentUser(users.find((user) => user.id === 1) || null);
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      });
    return () => { active = false; };
  }, []);

  if (loadError) {
    return <div className="page"><h2>Unable to load your group order</h2><p role="alert">{loadError}</p></div>;
  }
  if (!currentUser) return <div className="page" aria-live="polite">Loading group order...</div>;

  const combinedValue = currentUser.cartValue + selectedUsers.reduce(
    (total, user) => total + user.cartValue, 0
  );
  const totalMembers = selectedUsers.length + 1;

  async function handleCompleteOrder() {
    if (selectedUsers.length === 0) {
      setMessage("Select at least one friend before completing the simulation.");
      return;
    }
    if (combinedValue < currentUser.threshold) {
      setMessage(`Your combined basket is ₹${currentUser.threshold - combinedValue} below the illustrative minimum. Add another active cart first.`);
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      const result = await completeCoOrder(
        currentUser.id,
        selectedUsers.map((user) => user.id)
      );
      setMessage(result.alreadyProcessed
        ? "This simulated order was already processed; no duplicate friendships were created."
        : "Simulated group order completed. Your graph has been updated.");
      setSelectedUsers([]);
      onOrderComplete?.();
    } catch (error) {
      setMessage(error.message || "The simulated order could not be completed.");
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
          <div><h3>{currentUser.name} (You)</h3><p>{currentUser.hostel}</p></div>
          <h3>₹{currentUser.cartValue}</h3>
        </div>
        {selectedUsers.length === 0 ? (
          <p className="empty-message">No friends selected yet. Go to Recommendations and select an active cart.</p>
        ) : selectedUsers.map((user) => (
          <div className="member-card" key={user.id}>
            <div><h3>{user.name}</h3><p>{user.hostel}</p></div>
            <h3>₹{user.cartValue}</h3>
          </div>
        ))}
        <div className="order-summary">
          <div><span>Illustrative Minimum</span><strong>₹{currentUser.threshold}</strong></div>
          <div><span>Total Members</span><strong>{totalMembers}</strong></div>
          <div><span>Combined Cart Value</span><strong>₹{combinedValue}</strong></div>
        </div>
        <p className="order-message">
          {combinedValue >= currentUser.threshold
            ? "Combined basket reaches the illustrative minimum."
            : `Add ₹${currentUser.threshold - combinedValue} more to reach the illustrative minimum.`}
        </p>
        <button className="complete-btn" onClick={handleCompleteOrder}
          disabled={loading || selectedUsers.length === 0 || combinedValue < currentUser.threshold}>
          {loading ? "Processing..." : "Complete Group Order"}
        </button>
        {message && <p className="order-message" role="status">{message}</p>}
        <p className="order-message">Demo only: completing this simulation creates friendship links between the selected participants. No retailer order or payment is placed.</p>
      </div>
    </div>
  );
}

export default SplitConnect;
