import { useMemo, useState } from "react";
import { Search, UserPlus, Users, UserCheck, Clock3, Check, X, MapPin, Sparkles } from "lucide-react";

const initialPeople = [
  { id: 2, name: "Arjun Reddy", hostel: "Block A · Room 214", year: "3rd year · CSE", mutual: ["Rohit", "Sai", "Varun"], mutualCount: 3, status: "Open to group orders", cart: true },
  { id: 4, name: "Rohit Kumar", hostel: "Block A · Room 118", year: "3rd year · CSE", mutual: ["Arjun", "Sai"], mutualCount: 2, status: "Cart active", cart: true },
  { id: 5, name: "Sai Charan", hostel: "Block B · Room 307", year: "2nd year · IT", mutual: ["Arjun", "Rohit"], mutualCount: 2, status: "Cart active", cart: true },
  { id: 6, name: "Varun Teja", hostel: "Block A · Room 221", year: "3rd year · ECE", mutual: ["Arjun"], mutualCount: 1, status: "Cart active", cart: true },
  { id: 3, name: "Karthik Rao", hostel: "Block B · Room 109", year: "2nd year · CSE", mutual: [], mutualCount: 0, status: "No active cart", cart: false },
  { id: 7, name: "Nikhil Sharma", hostel: "Block C · Room 402", year: "1st year · CSE", mutual: ["Sai"], mutualCount: 1, status: "No active cart", cart: false },
];

const initialFriends = [
  { id: 8, name: "Priya Sharma", hostel: "Block A · Room 105", year: "3rd year · CSE", mutualCount: 4 },
];

function Avatar({ name, small = false }) {
  return <div className={small ? "social-avatar social-avatar-small" : "social-avatar"}>{name.split(" ").map(part => part[0]).slice(0, 2).join("")}</div>;
}

export default function SocialNetwork() {
  const [people, setPeople] = useState(initialPeople);
  const [friends, setFriends] = useState(initialFriends);
  const [incoming, setIncoming] = useState([{ id: 9, name: "Meghana R", hostel: "Block C · Room 212", year: "2nd year · ECE", mutualCount: 2 }]);
  const [sent, setSent] = useState([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("discover");
  const [notice, setNotice] = useState("This is an interactive preview using sample student profiles. Changes are local to this preview.");

  const filtered = useMemo(() => people.filter(person => person.name.toLowerCase().includes(query.toLowerCase()) || person.hostel.toLowerCase().includes(query.toLowerCase())), [people, query]);
  const sendRequest = (person) => {
    setSent(current => current.some(item => item.id === person.id) ? current : [...current, person]);
    setPeople(current => current.filter(item => item.id !== person.id));
    setNotice("Friend request sent to " + person.name + ".");
  };
  const acceptRequest = (person) => {
    setFriends(current => [...current, person]);
    setIncoming(current => current.filter(item => item.id !== person.id));
    setNotice("You and " + person.name + " are now connected.");
  };
  const declineRequest = (person) => {
    setIncoming(current => current.filter(item => item.id !== person.id));
    setNotice("Request from " + person.name + " declined.");
  };
  const cancelRequest = (person) => {
    setSent(current => current.filter(item => item.id !== person.id));
    setPeople(current => [...current, person]);
    setNotice("Friend request cancelled.");
  };

  return <div className="page social-page">
    <div className="page-header"><div><h1>Your campus circle</h1><p>Find your people, see mutual connections and make group ordering easier.</p></div><div className="social-count-pill"><Users size={16}/>{friends.length} friends</div></div>
    <div className="social-hero">
      <div><span className="social-eyebrow"><Sparkles size={14}/> YOUR CAMPUS NETWORK</span><h2>Good food starts<br/>with good company.</h2><p>Connect with classmates and hostel mates. Your network helps you discover people to order with.</p></div>
      <div className="social-hero-art"><div className="social-orbit orbit-one"></div><div className="social-orbit orbit-two"></div><div className="social-orbit-center">F</div><span className="orbit-person orbit-p1">A</span><span className="orbit-person orbit-p2">R</span><span className="orbit-person orbit-p3">S</span><span className="orbit-person orbit-p4">V</span></div>
    </div>
    <div className="social-stats">
      <div><span>Friends</span><strong>{friends.length}</strong></div>
      <div><span>Incoming requests</span><strong>{incoming.length}</strong></div>
      <div><span>Sent requests</span><strong>{sent.length}</strong></div>
    </div>
    <div className="social-tabs">
      <button className={tab === "discover" ? "social-tab active" : "social-tab"} onClick={() => setTab("discover")}><Search size={16}/> Discover</button>
      <button className={tab === "friends" ? "social-tab active" : "social-tab"} onClick={() => setTab("friends")}><Users size={16}/> My friends <span>{friends.length}</span></button>
      <button className={tab === "requests" ? "social-tab active" : "social-tab"} onClick={() => setTab("requests")}><UserCheck size={16}/> Requests <span>{incoming.length}</span></button>
      <button className={tab === "sent" ? "social-tab active" : "social-tab"} onClick={() => setTab("sent")}><Clock3 size={16}/> Sent <span>{sent.length}</span></button>
    </div>
    {tab === "discover" && <>
      <div className="social-section-heading"><div><h2>People you may know</h2><p>Suggestions ranked by mutual connections.</p></div><label className="social-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search students or hostel"/></label></div>
      <div className="social-people-grid">{filtered.map(person => <article className="social-person-card" key={person.id}><div className="social-person-top"><Avatar name={person.name}/><span className={person.cart ? "social-online" : "social-offline"}>{person.cart ? "Cart open" : "Away"}</span></div><h3>{person.name}</h3><p className="social-person-year">{person.year}</p><p className="social-location"><MapPin size={13}/>{person.hostel}</p><div className="social-mutual"><div className="social-mini-avatars">{person.mutual.slice(0,3).map((name,index)=><span key={name} style={{zIndex:3-index}}>{name[0]}</span>)}</div><span>{person.mutualCount ? person.mutualCount + " mutual " + (person.mutualCount === 1 ? "friend" : "friends") : "No mutual friends yet"}</span></div><button className="social-primary-btn" onClick={() => sendRequest(person)}><UserPlus size={15}/> Add friend</button></article>)}</div>
      {filtered.length === 0 && <div className="social-empty">No students match that search.</div>}
    </>}
    {tab === "friends" && <><div className="social-section-heading"><div><h2>Your friends</h2><p>People in your FriendSuggest circle.</p></div></div><div className="social-list">{friends.map(person => <div className="social-list-row" key={person.id}><Avatar name={person.name} small/><div className="social-list-main"><strong>{person.name}</strong><span>{person.year} · {person.hostel}</span></div><span className="social-mutual-label">{person.mutualCount || 0} mutual friends</span><span className="social-connected"><UserCheck size={15}/> Connected</span></div>)}</div></>}
    {tab === "requests" && <><div className="social-section-heading"><div><h2>Friend requests</h2><p>Accept people into your campus circle.</p></div></div>{incoming.length ? <div className="social-list">{incoming.map(person => <div className="social-list-row" key={person.id}><Avatar name={person.name} small/><div className="social-list-main"><strong>{person.name}</strong><span>{person.year} · {person.hostel} · {person.mutualCount} mutual friends</span></div><button className="social-primary-btn compact" onClick={() => acceptRequest(person)}><Check size={15}/> Accept</button><button className="social-quiet-btn" onClick={() => declineRequest(person)}><X size={15}/> Decline</button></div>)}</div> : <div className="social-empty">You're all caught up. No incoming requests.</div>}</>}
    {tab === "sent" && <><div className="social-section-heading"><div><h2>Sent requests</h2><p>Requests waiting for a response.</p></div></div>{sent.length ? <div className="social-list">{sent.map(person => <div className="social-list-row" key={person.id}><Avatar name={person.name} small/><div className="social-list-main"><strong>{person.name}</strong><span>{person.year} · {person.hostel}</span></div><span className="social-pending"><Clock3 size={14}/> Pending</span><button className="social-quiet-btn" onClick={() => cancelRequest(person)}>Cancel</button></div>)}</div> : <div className="social-empty">No pending requests. Discover students to grow your circle.</div>}</>}
    <div className="social-demo-note">{notice}</div>
  </div>;
}
