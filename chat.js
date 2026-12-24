/* RIHULA Community Chat — standalone page */
(function () {
  "use strict";
  let user = null;
  let memberVerified = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
  }
  function time(value) { const d=new Date(value); return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}); }
  function day(value) { const d=new Date(value), n=new Date(); if(Number.isNaN(d.getTime())) return ""; if(d.toDateString()===n.toDateString()) return "Today"; const y=new Date(n); y.setDate(n.getDate()-1); if(d.toDateString()===y.toDateString()) return "Yesterday"; return d.toLocaleDateString([], {day:"numeric",month:"short",year:d.getFullYear()===n.getFullYear()?undefined:"numeric"}); }
  function mine(item) { return !!user?.auth_id && String(item.sender_auth_id || "") === String(user.auth_id); }
  function notify(message) { if(typeof showPopup==="function") showPopup(message); else console.info(message); }

  async function ready(){
    try {
      await window.waitForRihulaDb();
      if (memberVerified && user) return true;
      const { data: authData, error: authError } = await db.auth.getUser();
      if (authError || !authData?.user) { window.location.replace("login.html"); return false; }
      const { data: member, error: memberError } = await db.from("members")
        .select("auth_id,name,photo_url,is_member,is_admin,status")
        .eq("auth_id", authData.user.id).maybeSingle();
      if (memberError || !member || member.auth_id !== authData.user.id ||
          (member.is_member !== true && member.is_admin !== true) ||
          ["blocked","suspended","inactive","rejected"].includes(String(member.status || "").toLowerCase())) {
        await db.auth.signOut();
        window.location.replace("login.html");
        return false;
      }
      user = member;
      memberVerified = true;
      return true;
    } catch(e){ notify("RIHULA database is still connecting. Please try again."); return false; }
  }

  async function loadMessages(forceBottom=false){
    if(!await ready()) return;
    const box=document.getElementById("chatMessages"); if(!box) return;
    const near=box.scrollHeight-box.scrollTop-box.clientHeight<90;
    const {data,error}=await db.from("messages").select("id,sender_auth_id,name,message,audio_url,photo_url,status,created_at").order("created_at",{ascending:true});
    if(error){console.error(error);notify(error.message);return;}
    box.innerHTML=""; let last="";
    (data||[]).forEach(item=>{
      const d=day(item.created_at); if(d&&d!==last){box.insertAdjacentHTML("beforeend",`<div class="chat-date-divider">${escapeHtml(d)}</div>`);last=d;}
      const isMine=mine(item), audio=item.audio_url?`<audio class="chat-audio" controls preload="metadata"><source src="${escapeHtml(item.audio_url)}" type="audio/webm"></audio>`:`<p>${escapeHtml(item.message||"")}</p>`;
      const actions=isMine&&item.id!=null?`<div class="message-actions"><button type="button" onclick="copyMessage(${JSON.stringify(String(item.message||""))})">📋 Copy</button><button type="button" class="danger" onclick="deleteMessage(${JSON.stringify(String(item.id))})">🗑 Delete</button></div>`:"";
      box.insertAdjacentHTML("beforeend",`<div class="chat-message ${isMine?"my-msg":"other-msg"}"><div class="chat-header"><img src="${escapeHtml(item.photo_url||"images/logo.jpg")}" class="chat-avatar" alt=""><h4>${escapeHtml(item.name||"Member")}</h4></div>${audio}<div class="chat-footer"><span class="chat-time">${escapeHtml(time(item.created_at))}</span>${isMine?`<span class="chat-status">${item.status==="read"?"✓✓":"✓"}</span>`:""}</div>${actions}</div>`);
    });
    if(forceBottom||near) requestAnimationFrame(()=>box.scrollTop=box.scrollHeight);
  }

  async function loadOnlineMembers(){
    if(!await ready()) return;
    const box=document.getElementById("onlineMembers"); if(!box)return;
    const {data,error}=await db.rpc("get_public_member_presence"); if(error)return;
    const rows=(data||[]).sort((a,b)=>(a.online?0:1)-(b.online?0:1)||String(a.name||"").localeCompare(String(b.name||"")));
    box.innerHTML=rows.map(m=>{const on=m.online===true;const first=escapeHtml(String(m.name||"Member").split(/\s+/)[0]);return `<button type="button" class="online-user" title="${escapeHtml(m.name||"Member")}"><div><img src="${escapeHtml(m.photo_url||"images/logo.jpg")}" class="online-avatar" alt="">${on?'<span class="online-dot"></span>':''}</div><small>${first}</small></button>`;}).join("");
    const summary=document.getElementById("chatOnlineSummary"); if(summary){const c=rows.filter(m=>m.online===true).length;summary.textContent=`${rows.length} member${rows.length===1?"":"s"} • ${c} online`;}
  }

  async function sendMessage(){
    if(!await ready())return;const input=document.getElementById("chatMessage"),btn=document.querySelector(".chatInput button"),message=input?.value.trim();if(!message)return;if(message.length>2000){notify("Message is too long. Maximum 2000 characters.");return;}
    btn.disabled=true;btn.textContent="…";
    try {
      const { data, error } = await db.functions.invoke("community-chat-send", { body: { message } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Your message could not be sent.");
      input.value="";
      await loadMessages(true);
    } catch (error) {
      notify(error?.message || "Your message could not be sent. Please try again.");
    } finally {
      btn.disabled=false;btn.textContent="Send";
    }
  }
  async function copyMessage(text){try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const a=document.createElement("textarea");a.value=text;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();document.execCommand("copy");a.remove();}notify("Message copied");}catch(e){notify("Could not copy the message");}}
  async function deleteMessage(id){
    if(typeof showConfirm==="function"&&!await showConfirm("Delete this message? This cannot be undone.",{title:"Delete message",confirmText:"Delete",danger:true}))return;
    try {
      const {data,error}=await db.functions.invoke("community-chat-delete",{body:{message_id:Number(id)}});
      if(error)throw error;
      if(!data?.success)throw new Error(data?.error||"Message could not be deleted.");
      await loadMessages(true);
    } catch(error) { notify(error?.message||"Message could not be deleted."); }
  }
  window.loadMessages=loadMessages;window.loadOnlineMembers=loadOnlineMembers;window.sendMessage=sendMessage;window.copyMessage=copyMessage;window.deleteMessage=deleteMessage;
  document.getElementById("chatMessage")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();sendMessage();}});
  loadMessages(true);loadOnlineMembers();setInterval(()=>{loadMessages(false);loadOnlineMembers();},5000);
})();
