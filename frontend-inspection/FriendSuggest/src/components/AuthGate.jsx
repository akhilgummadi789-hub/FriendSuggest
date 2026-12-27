import { useEffect, useState } from "react";
import { authClient } from "../services/auth";
import { apiRequest, setAccessToken } from "../services/api";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [invite, setInvite] = useState("");
  const [stage, setStage] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refreshSession() {
    const result = await authClient.getSession();
    if (result?.error) throw result.error;
    const current = result?.data?.session ? result.data : null;
    setSession(current);
    if (!current) {
      setAccessToken(null);
      setStage("auth");
      return;
    }

    // Neon Auth exposes the API JWT on the session in some SDK versions,
    // and through token() in newer versions. Prefer token() and fall back
    // to the documented session JWT for cross-origin React clients.
    const tokenResult = typeof authClient.token === "function"
      ? await authClient.token()
      : null;
    if (tokenResult?.error) throw tokenResult.error;
    const token = tokenResult?.data?.token || current.session?.token;
    if (!token) throw new Error("Your session is active, but Neon Auth did not return an API JWT. Please sign in again.");
    setAccessToken(token);

    try {
      const me = await apiRequest("/me");
      setProfile(me);
      setStage("ready");
    } catch (err) {
      if (err.status === 403) setStage("profile");
      else throw err;
    }
  }

  useEffect(() => {
    let active = true;

    async function initializeSession() {
      try {
        const result = await authClient.getSession();
        if (result?.error) throw result.error;
        if (!active) return;

        const current = result?.data?.session ? result.data : null;
        setSession(current);

        if (!current) {
          setAccessToken(null);
          setStage("auth");
          return;
        }

        // Neon Auth exposes the API JWT on the session in some SDK versions,
        // and through token() in newer versions. Prefer token() and fall back
        // to the documented session JWT for cross-origin React clients.
        const tokenResult = typeof authClient.token === "function"
          ? await authClient.token()
          : null;
        if (tokenResult?.error) throw tokenResult.error;
        const token = tokenResult?.data?.token || current.session?.token;
        if (!token) throw new Error("Your session is active, but Neon Auth did not return an API JWT. Please sign in again.");
        if (!active) return;
        setAccessToken(token);

        try {
          const me = await apiRequest("/me");
          if (!active) return;
          setProfile(me);
          setStage("ready");
        } catch (err) {
          if (!active) return;
          if (err.status === 403) setStage("profile");
          else throw err;
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || "Unable to restore your session.");
        setStage("auth");
      }
    }

    initializeSession();
    return () => { active = false; };
  }, []);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({ email, password, name });
        if (result.error) throw result.error;
        setStage("verify");
      } else {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) throw result.error;
        await refreshSession();
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmail(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp });
      if (result.error) throw result.error;
      await refreshSession();
    } catch (err) {
      setError(err.message || "Email verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await apiRequest("/me/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: name || session?.user?.name || "Campus student",
          invitation_code: invite,
        }),
      });
      setProfile(created);
      setStage("ready");
    } catch (err) {
      setError(err.message || "Could not create your campus profile.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      const result = await authClient.signOut();
      if (result?.error) throw result.error;
      setAccessToken(null);
      setSession(null);
      setProfile(null);
      setStage("auth");
    } catch (err) {
      setError(err.message || "Unable to sign out. Please try again.");
    }
  }

  if (stage === "loading") return <div className="auth-screen">Restoring your session…</div>;
  if (stage === "ready") return children({ session, profile, signOut });

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={stage === "verify" ? verifyEmail : stage === "profile" ? createProfile : submitAuth}>
        <h1>FriendSuggest</h1>
        <p>{stage === "verify" ? "Enter the verification code sent to your email." : stage === "profile" ? "Your email is verified. Enter your campus invitation code to create your profile." : "Sign in or create your campus account."}</p>
        {stage === "auth" && <>
          {mode === "signup" && <input aria-label="Name" placeholder="Display name" value={name} onChange={(e) => setName(e.target.value)} required />}
          <input aria-label="Email" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input aria-label="Password" type="password" placeholder="Password" minLength="8" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </>}
        {stage === "verify" && <input aria-label="Verification code" inputMode="numeric" placeholder="6-digit email code" value={otp} onChange={(e) => setOtp(e.target.value)} required />}
        {stage === "profile" && <>
          <input aria-label="Display name" placeholder="Campus display name" value={name || session?.user?.name || ""} onChange={(e) => setName(e.target.value)} required />
          <input aria-label="Invitation code" placeholder="Campus invitation code" value={invite} onChange={(e) => setInvite(e.target.value)} required />
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="complete-btn" disabled={busy}>{busy ? "Please wait…" : stage === "verify" ? "Verify email" : stage === "profile" ? "Create campus profile" : mode === "signup" ? "Create account" : "Sign in"}</button>
        {stage === "auth" && <button type="button" className="auth-switch" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>{mode === "signup" ? "Already have an account? Sign in" : "New to FriendSuggest? Create an account"}</button>}
        {stage === "verify" && <button type="button" className="auth-switch" onClick={() => setStage("auth")}>Back to sign in</button>}
      </form>
    </div>
  );
}
