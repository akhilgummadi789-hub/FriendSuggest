import { useEffect, useState } from "react";
import { getUsers, completeCoOrder, clearCompletedCarts } from "../services/api";

function SplitConnect({selectedUsers,setSelectedUsers,onOrderComplete}) {
  const [currentUser,setCurrentUser]=useState(null); const [loadError,setLoadError]=useState(""); const [message,setMessage]=useState(""); const [loading,setLoading]=useState(false);
  useEffect(()=>{let active=true;getUsers().then(users=>{if(active)setCurrentUser(users.find(user=>user.id===1)||null)}).catch(error=>{if(active)setLoadError(error.message)});return()=>{active=false}},[]);
  if(loadError)return <div className="page"><h2>Unable to load group order</h2><p role="alert">{loadError}</p></div>;
  if(!currentUser)return <div className="page" aria-live="polite">Preparing your shared basket…</div>;
  const members=[currentUser,...selectedUsers];
  const combinedValue=members.reduce((sum,user)=>sum+user.cartValue,0);
  const threshold=currentUser.threshold;
  const progress=Math.min(100,combinedValue/threshold*100);
  async function complete(){
    if(!selectedUsers.length){setMessage("Add at least one person before completing the demo order.");return}
    if(combinedValue<threshold){setMessage("Add ₹"+(threshold-combinedValue)+" more to reach the illustrative minimum.");return}
    try{setLoading(true);setMessage("");const result=await completeCoOrder(currentUser.id,selectedUsers.map(user=>user.id));setMessage(result.alreadyProcessed?"This demo order was already processed.":"Demo group order completed. The backend graph has been updated with the new connections.");setSelectedUsers([]);onOrderComplete?.()}catch(error){setMessage(error.message||"Could not complete the simulated order.")}finally{setLoading(false)}
  }
  return <div className="page">
    <div className="page-header"><div><h1>Your shared basket</h1><p>Bring small hostel orders together. Review the sample items before completing the simulation.</p></div></div>
    <div className="split-card"><h2>Order participants</h2>
      {members.map(user=><div className="member-card" key={user.id}><div><h3>{user.name}{user.id===currentUser.id?" · You":""}</h3><p>{user.hostel} · {user.items.length} sample items</p></div><h3>₹{user.cartValue}</h3></div>)}
      <div className="chart-container" style={{marginTop:18}}><h2>Items in the combined basket</h2>
        {members.flatMap(user=>user.items.map((item,index)=><div className="member-card" key={user.id+"-"+index}><div><h3>{item.name} × {item.qty}</h3><p>Added by {user.name}</p></div><h3>₹{item.price*item.qty}</h3></div>))}
      </div>
      <div className="order-summary"><div><span>Participants</span><strong>{members.length}</strong></div><div><span>Combined sample basket</span><strong>₹{combinedValue}</strong></div><div><span>Illustrative order minimum</span><strong>₹{threshold}</strong></div><div><span>Per-person item total</span><strong>Shown above</strong></div></div>
      <div className="progress-info"><span>Basket progress</span><span>{Math.round(progress)}%</span></div><div className="progress-bar"><div className="progress-fill" style={{width:progress+"%"}}/></div>
      <p className="order-message">{combinedValue>=threshold?"The sample basket has reached its illustrative minimum.":"₹"+(threshold-combinedValue)+" more needed to reach the illustrative minimum."}</p>
      <button className="complete-btn" onClick={complete} disabled={loading||selectedUsers.length===0||combinedValue<threshold}>{loading?"Completing…":"Complete demo group order"}</button>
      {message&&<p className="order-message" role="status">{message}</p>}
      <p className="notice">Demonstration only: this action records a simulated co-order and updates the recommendation graph. It does not contact a restaurant, place a Swiggy/Zomato order, collect payment or split delivery charges. Sample cart values and the ₹199 threshold are illustrative.</p>
    </div>
  </div>;
}
export default SplitConnect;
