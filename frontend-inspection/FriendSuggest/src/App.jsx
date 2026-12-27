import { useState } from "react";
import Navbar from "./components/Navbar";
import AuthGate from "./components/AuthGate";
import Dashboard from "./pages/Dashboard";
import Recommendations from "./pages/Recommendations";
import SplitConnect from "./pages/SplitConnect";
import Benchmark from "./pages/BenchMark";
import "./index.css";

function AuthenticatedApp({ profile, signOut }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [darkMode, setDarkMode] = useState(true);
  function refreshRecommendations() { setRefreshKey((previous) => previous + 1); }
  return (
    <div className={darkMode ? "app dark-theme" : "app light-theme"}>
      <Navbar activePage={activePage} setActivePage={setActivePage} />
      <main className="main-content">
        <header className="topbar">
          <div><h2>{activePage}</h2><p>Campus commerce, made social. Signed in as {profile?.display_name?.trim?.() || profile?.name?.trim?.() || profile?.user?.name?.trim?.() || "student"}.</p></div>
          <div className="topbar-actions">
            <button className="theme-toggle" onClick={() => setDarkMode(!darkMode)}>{darkMode ? "☀ Light Mode" : "☾ Dark Mode"}</button>
            <button className="theme-toggle" onClick={signOut}>Sign out</button>
          </div>
        </header>
        {activePage === "Dashboard" && <Dashboard />}
        {activePage === "Recommendations" && <Recommendations selectedUsers={selectedUsers} setSelectedUsers={setSelectedUsers} refreshKey={refreshKey} />}
        {activePage === "Split & Connect" && <SplitConnect selectedUsers={selectedUsers} setSelectedUsers={setSelectedUsers} onOrderComplete={refreshRecommendations} />}
        {activePage === "Benchmark" && <Benchmark />}
      </main>
    </div>
  );
}
export default function App() {
  return <AuthGate>{(auth) => <AuthenticatedApp {...auth} />}</AuthGate>;
}
