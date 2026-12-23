(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'KSh '+Number(n||0).toLocaleString('en-KE',{maximumFractionDigits:2});
 async function loadRequests(){
  const {data,error}=await db.from('withdrawal_requests').select('id,amount,reason,status,admin_note,created_at,reviewed_at').order('created_at',{ascending:false}).limit(20);
  if(error)throw error;
  $('memberWithdrawalRequests').innerHTML=data?.length?data.map(r=>`<article class="rihula-request-item"><strong>${money(r.amount)} · ${esc(r.status.toUpperCase())}</strong><span>${esc(r.reason)}</span><small>Requested ${new Date(r.created_at).toLocaleString('en-KE')}${r.reviewed_at?' · Reviewed '+new Date(r.reviewed_at).toLocaleString('en-KE'):''}</small>${r.admin_note?`<small>Admin note: ${esc(r.admin_note)}</small>`:''}</article>`).join(''):'<p>No withdrawal requests yet.</p>';
 }
 async function loadNotifications(){
  // Always scope this member-facing list to the signed-in account.
  // Admin RLS can otherwise expose notifications sent to every member.
  const {data:userData,error:userError}=await db.auth.getUser();
  if(userError||!userData?.user?.id)throw new Error('Please sign in again.');
  const {data,error}=await db.from('notifications')
   .select('id,title,message,category,read_at,created_at')
   .eq('recipient_auth_id',userData.user.id)
   .order('created_at',{ascending:false})
   .limit(20);
  if(error)throw error;
  $('memberNotifications').innerHTML=data?.length?data.map(n=>`<article class="rihula-request-item${n.read_at?' is-read':''}"><strong>${esc(n.title)}</strong><span>${esc(n.message)}</span><small>${new Date(n.created_at).toLocaleString('en-KE')} · ${n.read_at?'Read':'Unread'}</small>${n.read_at?'':`<button type="button" class="rihula-mark-read" data-notification-read="${esc(n.id)}">Mark as read</button>`}</article>`).join(''):'<p>You have no notifications.</p>';
 }
 async function init(){
  const form=$('memberWithdrawalRequestForm');
  const requests=$('memberWithdrawalRequests');
  const notifications=$('memberNotifications');
  if(!form && !requests && !notifications)return;
  try{
   await window.waitForRihulaDb?.();
   const {data,error}=await db.auth.getUser();
   if(error||!data?.user)throw new Error('Please sign in again.');
   const tasks=[];
   if(requests)tasks.push(loadRequests());
   if(notifications)tasks.push(loadNotifications());
   await Promise.all(tasks);
  }catch(e){
   const status=$('memberWithdrawalRequestStatus');
   if(status)status.textContent=e.message||'Could not load account services.';
   if(requests)requests.textContent=e.message||'Could not load withdrawal requests.';
   if(notifications)notifications.textContent=e.message||'Could not load notifications.';
  }
  if(form){
   form.addEventListener('submit',async e=>{
    e.preventDefault();const amount=Number($('memberWithdrawalAmount').value),reason=$('memberWithdrawalReason').value.trim();const status=$('memberWithdrawalRequestStatus');
    if(!Number.isFinite(amount)||amount<=0||!reason){status.textContent='Enter a valid amount and reason.';return;}
    const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Submitting securely…';
    try{const {error}=await db.rpc('submit_withdrawal_request',{p_amount:amount,p_reason:reason});if(error)throw error;form.reset();status.textContent='Request submitted. It will not affect your balance until an administrator approves it.';if(requests)await loadRequests();}
    catch(err){status.textContent=err.message||'Unable to submit request.';}
    finally{button.disabled=false;}
   });
  }
  if(notifications){
   notifications.addEventListener('click',async e=>{const b=e.target.closest('[data-notification-read]');if(!b)return;b.disabled=true;try{const {error}=await db.from('notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notificationRead);if(error)throw error;await loadNotifications();}catch(err){b.disabled=false;console.error(err);}});
  }
 }
 document.addEventListener('DOMContentLoaded',init);
})();
