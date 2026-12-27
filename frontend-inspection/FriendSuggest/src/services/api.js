import { authClient } from "./auth";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Neon Auth puts the API JWT in data.session.token. The SDK caches the session
// and fetches a new one shortly before the 15-minute JWT expires.
// Do not use authClient.token() here: in @neon/auth 0.8.x it can be answered
// from that session cache, which has no `token` field.
async function getApiToken() {
  const { data, error } = await authClient.getSession();
  if (error) throw error;
  const token = data?.session?.token;
  // A JWT has three dot-separated parts; an opaque session token does not.
  if (token?.split(".").length !== 3) {
    throw new Error("Neon Auth did not return an API JWT. Please sign in again.");
  }
  return token;
}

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

export async function apiRequest(endpoint, options = {}) {
  const token = await getApiToken();

  let response;
  try {
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);
    response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error("Unable to reach FriendSuggest. Check your connection and try again.");
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const detail = payload.detail;
    const message = typeof detail === "string"
      ? detail
      : detail?.message || `Request failed (${response.status}). Please try again.`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export async function getMe() {
  const data = await apiRequest("/me");
  return { ...getProfile(data.user_id), name: data.display_name };
}

export async function getUsers() {
  const data = await apiRequest("/users");
  return data.users.map(getProfile);
}

export async function getRecommendations() {
  const data = await apiRequest("/recommendations/me");
  return data.recommendations.map((recommendation) => ({
    id: recommendation.user_id,
    ...getProfile(recommendation.user_id),
    name: recommendation.display_name || getProfile(recommendation.user_id).name,
    mutualCount: recommendation.mutual_count,
    recommendationType: recommendation.recommendation_type || "mutual_friends",
    mutualFriends: recommendation.mutual_friends.map(
      (friendId) => getProfile(friendId).name
    ),
  }));
}

export async function completeCoOrder(selectedUserIds) {
  const orderId = `ORDER-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
  const result = await apiRequest("/coorders/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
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
