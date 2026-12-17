(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const TILL_NUMBER = '4537422';
  let payments = [];
  let members = [];
  const money = value => 'KSh ' + Number(value || 0).toLocaleString('en-KE',{maximumFractionDigits:2});
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const say = (id, message, error=false) => { const el=$(id); if(el){el.textContent=message;el.style.color=error?'#b42318':'';} };
  async function ready(){
    if(typeof window.waitForRihulaDb==='function') await window.waitForRihulaDb();
    if(!window.db) throw new Error('Supabase connection is not ready.');
    if(!window.RihulaAdmin?.requireAdmin) throw new Error('Admin security module is unavailable.');
    const admin=await window.RihulaAdmin.requireAdmin();
    if(!admin) throw new Error('Administrator access is required.');
  }
  async function load(){
    say('tillFeedback','Loading Till payments…');
    try{
      await ready();
      const [p,m]=await Promise.all([
        window.db.from('rihula_till_payments').select('id,trans_id,amount,payer_phone,bill_ref_number,transaction_time,business_shortcode,first_name,middle_name,last_name,member_id,member_phone,status,created_at,processed_at').order('created_at',{ascending:false}).limit(500),
        window.db.from('members').select('id,name,phone,status,is_member').order('name',{ascending:true})
      ]);
      if(p.error) throw p.error;
      if(m.error) throw m.error;
      payments=p.data||[];
      members=(m.data||[]).filter(x=>x.is_member!==false&&!['blocked','suspended','inactive','pending','rejected'].includes(String(x.status||'active').toLowerCase()));
      render();
      say('tillFeedback',payments.length?'Showing the latest '+payments.length+' receipts.':'No direct Till receipts have arrived yet.');
    }catch(error){console.error('RIHULA Till payments:',error);say('tillFeedback',error.message||'Could not load Till payments.',true);}
  }
  function render(){
    $('countAll').textContent=payments.length;
    $('countCredited').textContent=payments.filter(x=>x.status==='credited').length;
    $('countUnmatched').textContent=payments.filter(x=>x.status==='unmatched').length;
    $('countReview').textContent=payments.filter(x=>x.status==='review').length;
    const filter=$('statusFilter').value;
    const rows=payments.filter(x=>filter==='all'||x.status===filter);
    const host=$('tillPayments');
    if(!rows.length){host.innerHTML='<div class="till-empty">No payments in this status.</div>';return;}
    host.innerHTML=rows.map(p=>{
      const payerName=[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ');
      const member=members.find(m=>Number(m.id)===Number(p.member_id));
      const date=p.created_at?new Date(p.created_at).toLocaleString('en-KE'):'Date unavailable';
      const canAssign=p.status==='unmatched'||p.status==='review';
      const options=members.map(m=>`<option value="${m.id}" ${Number(m.id)===Number(p.member_id)?'selected':''}>${esc(m.name)} — ${esc(m.phone)}</option>`).join('');
      return `<article class="till-payment" data-payment-id="${p.id}">
        <div><strong>${esc(p.trans_id)}</strong><small>${esc(payerName||'M-Pesa sender')} · ${esc(p.payer_phone||'Phone unavailable')}<br>Bill reference: ${esc(p.bill_ref_number||'—')} · ${esc(date)}</small><span class="till-status ${esc(p.status)}">${esc(p.status)}</span></div>
        <div><strong class="till-amount">${money(p.amount)}</strong><small>${member?'Member: '+esc(member.name):p.member_phone?'Linked phone: '+esc(p.member_phone):'Not yet linked to a member'}<br>Till: ${esc(p.business_shortcode||TILL_NUMBER)}</small></div>
        <div class="till-match">${canAssign?`<select aria-label="Choose member for receipt ${esc(p.trans_id)}"><option value="">Assign to member…</option>${options}</select><button class="till-btn assign-payment" type="button">Credit member</button>`:'<small>Account updated</small>'}</div>
      </article>`;
    }).join('');
    host.querySelectorAll('.assign-payment').forEach(btn=>btn.addEventListener('click',assign));
  }
  async function assign(event){
    const card=event.currentTarget.closest('[data-payment-id]');
    const memberId=Number(card.querySelector('select')?.value);
    const paymentId=Number(card.dataset.paymentId);
    if(!memberId){say('tillFeedback','Choose a member before assigning this receipt.',true);return;}
    const member=members.find(x=>Number(x.id)===memberId);
    if(!member)return;
    if(!confirm(`Credit ${money(payments.find(x=>Number(x.id)===paymentId)?.amount)} to ${member.name} (${member.phone})? Check the M-Pesa receipt and member carefully.`))return;
    const button=event.currentTarget;button.disabled=true;button.textContent='Processing…';
    try{
      const {data,error}=await window.db.rpc('assign_rihula_till_payment',{p_payment_id:paymentId,p_member_id:memberId});
      if(error)throw error;
      if(data?.ok!==true)throw new Error('The database did not confirm the assignment.');
      say('tillFeedback',data.duplicate?'This receipt was already credited; no second contribution was created.':'Payment assigned and member contribution recorded.');
      await load();
    }catch(error){console.error(error);say('tillFeedback',error.message||'Could not assign payment.',true);button.disabled=false;button.textContent='Credit member';}
  }
  async function register(){
    const button=$('registerCallbacks');
    if(!confirm(`Register Safaricom C2B callback URLs for Till ${TILL_NUMBER}? This changes the callback URLs registered with Safaricom. Continue only if your Supabase Daraja secrets and environment are correct.`))return;
    button.disabled=true;button.textContent='Registering…';say('registerStatus','Contacting Safaricom…');
    try{
      await ready();
      const {data,error}=await window.db.functions.invoke('rihula-collections',{body:{action:'register',confirmProductionRegistration:true,confirmTillNumber:TILL_NUMBER}});
      if(error)throw error;
      if(!data?.success)throw new Error(data?.error||'Safaricom did not confirm callback registration.');
      say('registerStatus',`Safaricom accepted callback registration for Till ${data.tillNumber} (${data.environment}).`);
    }catch(error){console.error('C2B callback registration:',error);say('registerStatus',error.message||'Callback registration failed.',true);}
    finally{button.disabled=false;button.textContent='Register Till callbacks';}
  }
  document.addEventListener('DOMContentLoaded',()=>{
    $('refreshTill')?.addEventListener('click',load);
    $('statusFilter')?.addEventListener('change',render);
    $('registerCallbacks')?.addEventListener('click',register);
    load();
  });
})();
