(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'KSh '+Number(n||0).toLocaleString('en-KE',{maximumFractionDigits:2});
 let currentUserId=null;
 async function loadRequests(){
  const {data,error}=await db.from('withdrawal_requests').select('id,amount,reason,status,admin_note,created_at,reviewed_at').order('created_at',{ascending:false}).limit(20);
  if(error)throw error;
  const target=$('memberWithdrawalRequests'); if(!target)return;
  target.innerHTML=data?.length?data.map(r=>`<article class="rihula-request-item"><strong>${money(r.amount)} · ${esc(r.status.toUpperCase())}</strong><span>${esc(r.reason)}</span><small>Requested ${new Date(r.created_at).toLocaleString('en-KE')}${r.reviewed_at?' · Reviewed '+new Date(r.reviewed_at).toLocaleString('en-KE'):''}</small>${r.admin_note?`<small>Admin note: ${esc(r.admin_note)}</small>`:''}</article>`).join(''):'<p>No withdrawal requests yet.</p>';
 }
 function notificationIcon(n){
  const t=((n.category||'')+' '+(n.title||'')+' '+(n.message||'')).toLowerCase();
  if(t.includes('mpesa')||t.includes('m-pesa')||t.includes('contribution')||t.includes('payment'))return ['wallet','rihula-icon-wallet'];
  if(t.includes('greeting')||t.includes('morning')||t.includes('welcome'))return ['sun','rihula-icon-sun'];
  if(t.includes('announcement')||t.includes('notice'))return ['megaphone','rihula-icon-megaphone'];
  return ['message','rihula-icon-message'];
 }
 async function loadNotifications(){
  const target=$('memberNotifications'); if(!target)return;
  const {data,error}=await db.from('notifications').select('id,title,message,category,read_at,created_at')
   .eq('recipient_auth_id',currentUserId).is('deleted_at',null).order('created_at',{ascending:false}).limit(100);
  if(error)throw error;
  const rows=data||[], unread=rows.filter(n=>!n.read_at).length;
  const actions=`<div class="rihula-notification-actions"><button class="rihula-mark-all" type="button" data-notification-mark-all ${unread?'':'disabled'}><span aria-hidden="true">✓</span> Mark all as read</button><button class="rihula-clear-all" type="button" data-notification-clear-all ${rows.length?'':'disabled'}><span aria-hidden="true">▣</span> Clear all</button></div>`;
  const cards=rows.length?rows.map(n=>{const [kind,iconClass]=notificationIcon(n);const stamp=new Date(n.created_at).toLocaleString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});return `<article class="rihula-notification-card ${n.read_at?'is-read':'is-unread'}"><div class="rihula-notification-icon ${iconClass}" aria-hidden="true">${kind==='wallet'?'▣':kind==='sun'?'☼':kind==='megaphone'?'◢':'▤'}</div><div class="rihula-notification-copy"><strong>${esc(n.title||'Notification')}</strong><p>${esc(n.message||'')}</p><div class="rihula-notification-meta"><span class="rihula-clock" aria-hidden="true">◷</span><time>${stamp}</time><span class="rihula-status-dot">·</span><span class="rihula-read-state">${n.read_at?'Read':'Unread'}</span></div></div><div class="rihula-notification-item-actions">${n.read_at?'':`<button class="rihula-item-read" type="button" data-notification-read="${esc(n.id)}">Mark as read</button>`}<button class="rihula-item-delete" type="button" data-notification-delete="${esc(n.id)}" aria-label="Delete notification" title="Delete">▣</button></div></article>`;}).join(''):'<p class="rihula-notifications-empty">You have no notifications.</p>';
  target.innerHTML=actions+`<div class="rihula-notification-list">${cards}</div><div class="rihula-unread-banner"><span aria-hidden="true">i</span><strong>You have ${unread} unread notification${unread===1?'':'s'}</strong></div>`;
 }
 async function updateNotifications(query){
  const {error}=await query; if(error)throw error; await loadNotifications();
 }
 async function handleNotificationClick(e){
  const read=e.target.closest('[data-notification-read]');
  const del=e.target.closest('[data-notification-delete]');
  const markAll=e.target.closest('[data-notification-mark-all]');
  const clearAll=e.target.closest('[data-notification-clear-all]');
  const now=new Date().toISOString();
  try{
   if(read){read.disabled=true;await updateNotifications(db.from('notifications').update({read_at:now}).eq('id',read.dataset.notificationRead).eq('recipient_auth_id',currentUserId).is('deleted_at',null));}
   else if(del){del.disabled=true;await updateNotifications(db.from('notifications').update({deleted_at:now}).eq('id',del.dataset.notificationDelete).eq('recipient_auth_id',currentUserId).is('deleted_at',null));}
   else if(markAll){markAll.disabled=true;await updateNotifications(db.from('notifications').update({read_at:now}).eq('recipient_auth_id',currentUserId).is('deleted_at',null).is('read_at',null));}
   else if(clearAll){if(!window.confirm('Clear all your notifications? This only hides them from your list. Financial records and other members’ notifications will not be deleted.'))return;clearAll.disabled=true;await updateNotifications(db.from('notifications').update({deleted_at:now}).eq('recipient_auth_id',currentUserId).is('deleted_at',null));}
  }catch(err){console.error('RIHULA notification action failed:',err);window.alert(err.message||'Could not update notifications. Please try again.');await loadNotifications().catch(console.error);}
 }
 async function init(){
  const form=$('memberWithdrawalRequestForm');
  if(!$('memberNotifications')&&!form)return;
  try{await window.waitForRihulaDb?.();const {data,error}=await db.auth.getUser();if(error||!data?.user)throw new Error('Please sign in again.');currentUserId=data.user.id;await Promise.all([loadRequests(),loadNotifications()]);}
  catch(e){const status=$('memberWithdrawalRequestStatus');if(status)status.textContent=e.message||'Could not load account services.';else if($('memberNotifications'))$('memberNotifications').textContent=e.message||'Could not load notifications.';}
  if(form)form.addEventListener('submit',async e=>{
   e.preventDefault();const amount=Number($('memberWithdrawalAmount').value),reason=$('memberWithdrawalReason').value.trim(),status=$('memberWithdrawalRequestStatus');
   if(!Number.isFinite(amount)||amount<=0||!reason){status.textContent='Enter a valid amount and reason.';return;}
   const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Submitting securely…';
   try{const {error}=await db.rpc('submit_withdrawal_request',{p_amount:amount,p_reason:reason});if(error)throw error;form.reset();status.textContent='Request submitted. It will not affect your balance until an administrator approves it.';await loadRequests();}
   catch(err){status.textContent=err.message||'Unable to submit request.';}finally{button.disabled=false;}
  });
  const notifications=$('memberNotifications');if(notifications)notifications.addEventListener('click',handleNotificationClick);
 }
 document.addEventListener('DOMContentLoaded',init);
})();
