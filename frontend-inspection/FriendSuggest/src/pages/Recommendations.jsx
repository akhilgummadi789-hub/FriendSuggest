import { useEffect, useState } from "react";
import { getRecommendations, getFriends } from "../services/api";

function Recommendations({ selectedUsers, setSelectedUsers, refreshKey }) {
  const [users,setUsers]=useState([]); const [friends,setFriends]=useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  useEffect(()=>{let active=true;setLoading(true);setError("");Promise.all([getRecommendations(1),getFriends(1)]).then(([recommendations,friendList])=>{if(active){setFriends(friendList);setUsers(recommendations.filter(user=>!friendList.some(friend=>friend.id===user.id)))}}).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[refreshKey]);
  function toggle(user){setSelectedUsers(previous=>previous.some(item=>item.id===user.id)?previous.filter(item=>item.id!==user.id):[...previous,user])}
  if(loading)return <div className="page" aria-live="polite">Finding your campus connections…</div>;
  if(error)return <div className="page"><h1>People to order with</h1><p role="alert">{error}</p><button className="join-btn" onClick={()=>window.location.reload()}>Retry</button></div>;
  return <div className="page">
    <div className="page-header"><div><h1>People to order with</h1><p>Your friends appear above after a completed group order. Choose available people to build another shared basket.</p></div></div>
    <section className="split-card" style={{marginBottom:20}}><h2>My friends ({friends.length})</h2>{friends.length===0?<p className="empty-message">Your completed group-order connections will appear here.</p>:friends.map(friend=><div className="member-card" key={friend.id}><div><h3>{friend.name}</h3><p>{friend.hostel} · Member #{friend.id}</p></div><span className={friend.activeCart?"status active-status":"status inactive-status"}>{friend.activeCart?"Open to another group order":"Not available right now"}</span></div>)}</section>\n    <div className="notice">Ranked by mutual-friend count from the recommendation graph. Cart values, hostel labels and sample items are illustrative demo data.</div>
    {users.length===0?<p className="empty-message">No second-degree recommendations are available for this account yet.</p>:<div className="recommendation-list">{users.map(user=>{
      const chosen=selectedUsers.some(item=>item.id===user.id);
      return <article className="recommendation-card" key={user.id}>
        <div className="user-info"><div className="user-avatar">{user.name.charAt(0)}</div><div><h2>{user.name}</h2><p>{user.hostel} · Member #{user.id}</p></div></div>
        <div className="mutual-info"><h3>{user.mutualCount} mutual {user.mutualCount===1?"friend":"friends"}</h3><p>{user.mutualFriends.length?"Through "+user.mutualFriends.join(", "):"No mutual names available"}</p></div>
        <div className="cart-info"><p>Sample cart · ₹{user.cartValue}</p><span className={user.activeCart?"status active-status":"status inactive-status"}>{user.activeCart?"Open to group order":"No open cart"}</span></div>
        {user.activeCart?<button className={chosen?"join-btn selected-btn":"join-btn"} onClick={()=>toggle(user)}>{chosen?"Remove from group":"Add to group"}</button>:<button className="join-btn disabled-btn" disabled>Not available</button>}
      </article>
    })}</div>}
    <div className="selection-summary"><h3>{selectedUsers.length} people selected</h3><p>Selected sample cart value: ₹{selectedUsers.reduce((sum,user)=>sum+user.cartValue,0).toLocaleString("en-IN")}. Continue to Split & Connect to review the combined basket.</p></div>
  </div>;
}
export default Recommendations;
