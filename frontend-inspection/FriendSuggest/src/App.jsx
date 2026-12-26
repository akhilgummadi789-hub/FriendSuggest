import { useState } from "react";

import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Recommendations from "./pages/Recommendations";
import SplitConnect from "./pages/SplitConnect";
import Benchmark from "./pages/Benchmark";

import "./index.css";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [darkMode, setDarkMode] = useState(true);

  function refreshRecommendations() {
    setRefreshKey((previous) => previous + 1);
  }

  return (
    <div className={darkMode ? "app dark-theme" : "app light-theme"}>

      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="main-content">

        <header className="topbar">
          <div>
            <h2>{activePage}</h2>
            <p>Campus commerce, made social.</p>
          </div>

          <button
            className="theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? "☀ Light Mode" : "☾ Dark Mode"}
          </button>
        </header>

        {activePage === "Dashboard" && <Dashboard />}

        {activePage === "Recommendations" && (
          <Recommendations
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
            refreshKey={refreshKey}
          />
        )}

        {activePage === "Split & Connect" && (
          <SplitConnect
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
            onOrderComplete={refreshRecommendations}
          />
        )}

        {activePage === "Benchmark" && <Benchmark />}

      </main>
    </div>
  );
}

export default App;
