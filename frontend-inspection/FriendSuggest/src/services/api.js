const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Illustrative storefront/cart data for the public walkthrough. Social graph
// membership and mutual-friend counts still come from the backend API.
const profiles = {
  1: { name: "Akhil", hostel: "Block A", cartValue: 180, threshold: 199, activeCart: true, items: [{name:"Masala Maggi",qty:2,price:25},{name:"Bread",qty:1,price:40},{name:"Cold coffee",qty:1,price:90}] },
  2: { name: "Arjun", hostel: "Block A", cartValue: 120, threshold: 199, activeCart: false, items: [{name:"Cup noodles",qty:2,price:30},{name:"Chocolate",qty:1,price:60}] },
  3: { name: "Karthik", hostel: "Block B", cartValue: 160, threshold: 199, activeCart: false, items: [{name:"Sandwich",qty:2,price:50},{name:"Juice",qty:2,price:30}] },
  4: { name: "Rohit", hostel: "Block A", cartValue: 90, threshold: 199, activeCart: true, items: [{name:"Veg puff",qty:2,price:25},{name:"Tea",qty:2,price:20}] },
  5: { name: "Sai", hostel: "Block B", cartValue: 140, threshold: 199, activeCart: true, items: [{name:"Fried rice",qty:1,price:90},{name:"Water",qty:1,price:20},{name:"Cookie",qty:1,price:30}] },
  6: { name: "Varun", hostel: "Block A", cartValue: 110, threshold: 199, activeCart: true, items: [{name:"Idli",qty:2,price:30},{name:"Filter coffee",qty:1,price:50}] },
};

const COMPLETED_CARTS_KEY = "friendsuggest.completedCartUserIds";

function getCompletedCartIds() {
  try {
    return JSON.parse(localStorage.getItem(COMPLETED_CARTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function clearCompletedCarts(userIds) {
  const completed = new Set(getCompletedCartIds());
  userIds.forEach((id) => completed.add(id));
  localStorage.setItem(COMPLETED_CARTS_KEY, JSON.stringify([...completed]));
}

function getProfile(id) {
  const profile = profiles[id] || {};
  const cartCompleted = getCompletedCartIds().includes(id);
  return {
    id, name: profile.name || `Campus member ${id}`,
    hostel: profile.hostel || "Hostel not specified",
    cartValue: cartCompleted ? 0 : (profile.cartValue ?? 0), threshold: profile.threshold ?? 199,
    activeCart: cartCompleted ? false : (profile.activeCart ?? false), items: cartCompleted ? [] : (profile.items || []),
  };
}

async function apiRequest(endpoint, options = {}) {
  let response;
  try { response = await fetch(`${API_URL}${endpoint}`, options); }
  catch { throw new Error("Unable to reach FriendSuggest. Check your connection and try again."); }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const detail = payload.detail;
    throw new Error(typeof detail === "string" ? detail : detail?.message || `Request failed (${response.status}). Please try again.`);
  }
  return response.json();
}

export async function getUsers() {
  const data = await apiRequest("/users");
  return data.users.map(getProfile);
}

export async function getFriends(userId) {
  const data = await apiRequest(`/users/${userId}/friends`);
  return data.friends.map(getProfile);
}

export async function getRecommendations(userId) {
  const data = await apiRequest(`/recommendations/${userId}`);
  return data.recommendations
    .map((recommendation) => ({
      ...getProfile(recommendation.user_id),
      mutualCount: recommendation.mutual_count,
      mutualFriends: recommendation.mutual_friends.map((friendId) => getProfile(friendId).name),
    }))
    .sort((a, b) => b.mutualCount - a.mutualCount || a.id - b.id);
}

export async function completeCoOrder(userId, selectedUserIds) {
  const orderId = `ORDER-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
  const result = await apiRequest("/coorders/complete", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, participant_ids: selectedUserIds, order_id: orderId }),
  });
  if (!result?.order_id) throw new Error("The server did not confirm the simulated co-order.");
  return { success: true, alreadyProcessed: result.already_processed, message: result.message, orderId: result.order_id };
}

export async function getBenchmark() {
  const data = await apiRequest("/benchmark");
  return data.datasets;
}
