
const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const profiles = {
  1: { name: "Srisha", hostel: "Block A", cartValue: 250, threshold: 500, activeCart: false },
  2: { name: "Ananya", hostel: "Block A", cartValue: 180, threshold: 500, activeCart: false },
  3: { name: "Priya", hostel: "Block B", cartValue: 300, threshold: 500, activeCart: false },
  4: { name: "Meghana", hostel: "Block A", cartValue: 150, threshold: 500, activeCart: true },
  5: { name: "Divya", hostel: "Block B", cartValue: 220, threshold: 500, activeCart: true },
};

function getProfile(id) {
  return {
    id,
    name: profiles[id]?.name || `User ${id}`,
    hostel: profiles[id]?.hostel || "Not specified",
    cartValue: profiles[id]?.cartValue ?? 0,
    threshold: profiles[id]?.threshold ?? 500,
    activeCart: profiles[id]?.activeCart ?? false,
  };
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `API request failed: ${response.status}`);
  }

  return response.json();
}

export async function getUsers() {
  const data = await apiRequest("/users");
  return data.users.map(getProfile);
}

export async function getRecommendations(userId) {
  const data = await apiRequest(`/recommendations/${userId}`);

  return data.recommendations.map((recommendation) => ({
    id: recommendation.user_id,
    ...getProfile(recommendation.user_id),
    mutualCount: recommendation.mutual_count,
    mutualFriends: recommendation.mutual_friends.map(
      (friendId) => getProfile(friendId).name
    ),
  }));
}

export async function completeCoOrder(userId, selectedUserIds) {
  const orderId = `ORDER-${Date.now()}`;
  const results = [];

  for (const selectedUserId of selectedUserIds) {
    const result = await apiRequest("/coorders/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_a: userId,
        user_b: selectedUserId,
        order_id: orderId,
      }),
    });

    if (
      !result ||
      !result.message ||
      !result.message.toLowerCase().includes("friend")
    ) {
      throw new Error(`Friendship with user ${selectedUserId} was not confirmed.`);
    }

    results.push(result);
  }

  return { success: true, message: "Co-order simulation completed.", results };
}

export async function getBenchmark() {
  const data = await apiRequest("/benchmark");
  return data.datasets;
}
