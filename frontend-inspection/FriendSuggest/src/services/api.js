const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const profiles = {
  1: { name: "Srisha", hostel: "Block A", cartValue: 180, threshold: 199, activeCart: false },
  2: { name: "Ananya", hostel: "Block A", cartValue: 120, threshold: 199, activeCart: false },
  3: { name: "Priya", hostel: "Block B", cartValue: 160, threshold: 199, activeCart: false },
  4: { name: "Meghana", hostel: "Block A", cartValue: 90, threshold: 199, activeCart: true },
  5: { name: "Divya", hostel: "Block B", cartValue: 140, threshold: 199, activeCart: true },
};

function getProfile(id) {
  return {
    id,
    name: profiles[id]?.name || `User ${id}`,
    hostel: profiles[id]?.hostel || "Not specified",
    cartValue: profiles[id]?.cartValue ?? 0,
    threshold: profiles[id]?.threshold ?? 199,
    activeCart: profiles[id]?.activeCart ?? false,
  };
}

async function apiRequest(endpoint, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, options);
  } catch {
    throw new Error("Unable to reach FriendSuggest. Check your connection and try again.");
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const detail = payload.detail;
    const message = typeof detail === "string"
      ? detail
      : detail?.message || `Request failed (${response.status}). Please try again.`;
    throw new Error(message);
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
  const orderId = `ORDER-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
  const result = await apiRequest("/coorders/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      participant_ids: selectedUserIds,
      order_id: orderId,
    }),
  });

  if (!result?.order_id) {
    throw new Error("The server did not confirm the simulated co-order.");
  }

  return {
    success: true,
    alreadyProcessed: result.already_processed,
    message: result.message,
    orderId: result.order_id,
  };
}

export async function getBenchmark() {
  const data = await apiRequest("/benchmark");
  return data.datasets;
}
