import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

export const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL, {
  adapter: BetterAuthReactAdapter(),
  // The Vite app and Neon Auth are on different origins. Credentials must be
  // configured on the client itself so getSession() and token() send cookies.
  fetchOptions: { credentials: "include" },
});
