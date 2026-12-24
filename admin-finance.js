(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const money = value => 'KSh ' + Number(value || 0).toLocaleString('en-KE', { maximumFractionDigits: 2 });
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  let lastReport = null;
  let members = [];
  let memberByPhone = new Map();
  let notificationSendInProgress = false;

  function normalizePhone(value) {
    let phone = String(value || '').replace(/\D/g, '');
    if (phone.startsWith('254')) phone = '0' + phone.slice(3);
    return phone;
  }

  function memberLabel(phone) {
    const member = memberByPhone.get(normalizePhone(phone));
    return member
      ? `<strong>${esc(member.name || 'Member')}</strong><small>${esc(phone)}</small>`
      : `<strong>Member</strong><small>${esc(phone)}</small>`;
  }

  function statusClass(status) {
    const value = String(status || 'pending').toLowerCase();
    return ['pending', 'approved', 'rejected', 'cancelled'].includes(value) ? value : 'unknown';
  }

  function localDate(date) {
    const value = new Date(date);
    return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  async function boot() {
    try {
      await window.waitForRihulaDb?.();
      const admin = await window.RihulaAdmin?.requireAdmin();
      if (!admin) throw new Error('Administrator access required.');

      $('financeApp').hidden = false;
      const today = localDate(new Date());
      const from = new Date();
      from.setDate(from.getDate() - 29);
      $('reportTo').value = today;
      $('reportFrom').value = localDate(from);

      // Load member names before rendering withdrawal requests.
      await loadMembers();
      await Promise.all([loadReport(), loadRequests(), loadRequestHistory(), loadAudit()]);
    } catch (error) {
      console.error('Finance Centre:', error);
      $('financeError').textContent = error?.message || 'Unable to open the Finance Centre. Check administrator access and database connectivity.';
      $('financeError').hidden = false;
    }
  }

  async function loadReport() {
    const from = $('reportFrom').value;
    const to = $('reportTo').value;
    $('reportStatus').textContent = 'Loading report…';

    const { data, error } = await db.rpc('get_rihula_admin_finance_summary', {
      p_from: from,
      p_to: to
    });
    if (error) throw error;

    lastReport = data || {};
    $('afContributions').textContent = money(data.contribution_total);
    $('afContributionCount').textContent = (data.contribution_count || 0) + ' records';
    $('afWithdrawals').textContent = money(data.withdrawal_total);
    $('afWithdrawalCount').textContent = (data.withdrawal_count || 0) + ' records';
    $('afNet').textContent = money(data.net_savings);
    $('afMpesaPending').textContent = Number(data.mpesa_pending_count || 0).toLocaleString();
    $('afMpesaPaid').textContent = (data.mpesa_paid_count || 0) + ' confirmed in period';
    $('afMembers').textContent = Number(data.member_count || 0).toLocaleString();
    $('afPendingRequests').textContent = Number(data.pending_withdrawal_requests || 0).toLocaleString();
    $('afMpesaConfirmed').textContent = Number(data.mpesa_paid_count || 0).toLocaleString();
    $('afContributionsCount').textContent = Number(data.contribution_count || 0).toLocaleString();
    $('reportStatus').textContent = `Report covers ${from} to ${to} (Africa/Nairobi).`;
  }

  async function loadRequests() {
    const { data, error } = await db.from('withdrawal_requests')
      .select('id,member_auth_id,member_phone,amount,reason,status,created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(100);
    if (error) throw error;

    $('requestCount').textContent = (data || []).length + ' pending';
    if (!data?.length) {
      $('requestRows').innerHTML = '<tr><td colspan="5">No pending withdrawal requests.</td></tr>';
      return;
    }

    $('requestRows').innerHTML = data.map(request => `
      <tr>
        <td>${memberLabel(request.member_phone)}</td>
        <td>${money(request.amount)}</td>
        <td>${esc(request.reason)}</td>
        <td>${new Date(request.created_at).toLocaleString('en-KE')}</td>
        <td><div class="af-row-actions">
          <button type="button" class="af-mini" data-review="approve" data-id="${esc(request.id)}">Approve</button>
          <button type="button" class="af-mini reject" data-review="reject" data-id="${esc(request.id)}">Reject</button>
        </div></td>
      </tr>`).join('');
  }

  async function loadRequestHistory() {
    const { data, error } = await db.from('withdrawal_requests')
      .select('id,member_phone,amount,reason,status,admin_note,created_at,reviewed_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;

    const target = $('withdrawalHistoryRows');
    if (!data?.length) {
      target.innerHTML = '<tr><td colspan="6">No withdrawal requests have been recorded yet.</td></tr>';
      return;
    }

    target.innerHTML = data.map(request => `
      <tr>
        <td>${memberLabel(request.member_phone)}</td>
        <td>${money(request.amount)}</td>
        <td>${esc(request.reason)}${request.admin_note ? `<small class="af-note">Admin note: ${esc(request.admin_note)}</small>` : ''}</td>
        <td><span class="af-status-pill ${statusClass(request.status)}">${esc(request.status)}</span></td>
        <td>${new Date(request.created_at).toLocaleString('en-KE')}</td>
        <td>${request.reviewed_at ? new Date(request.reviewed_at).toLocaleString('en-KE') : '—'}</td>
      </tr>`).join('');
  }

  async function review(id, decision) {
    const verb = decision === 'approve' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${verb} withdrawal request #${id}?`)) return;

    const note = window.prompt(decision === 'reject'
      ? 'Reason for rejection (optional):'
      : 'Admin note (optional):');
    if (note === null) return;

    const { error } = await db.rpc('review_withdrawal_request', {
      p_request_id: Number(id),
      p_decision: decision,
      p_admin_note: note.trim()
    });
    if (error) throw error;

    await Promise.all([loadRequests(), loadRequestHistory(), loadReport(), loadAudit()]);
  }

  async function loadAudit() {
    const { data, error } = await db.from('activity_logs')
      .select('id,admin_name,action,entity_type,created_at')
      .order('created_at', { ascending: false })
      .limit(12);
    if (error) throw error;

    $('financeAudit').innerHTML = (data || []).length
      ? data.map(row => `<div class="af-audit-item"><strong>${esc(row.action)}</strong><small>${esc(row.admin_name || 'Administrator')} · ${new Date(row.created_at).toLocaleString('en-KE')}</small></div>`).join('')
      : '<p>No audit events recorded yet.</p>';
  }

  async function loadMembers() {
    const { data, error } = await db.from('members')
      .select('auth_id,name,phone,status,is_member')
      .not('auth_id', 'is', null)
      .limit(1000);
    if (error) throw error;

    // A member table can contain legacy duplicate rows. Keep one selectable
    // recipient per authenticated account so one broadcast creates one row.
    const uniqueMembers = new Map();
    (data || []).forEach(member => {
      if (!member.auth_id || member.is_member !== true) return;
      if (String(member.status || '').toLowerCase() !== 'approved') return;
      if (!uniqueMembers.has(member.auth_id)) uniqueMembers.set(member.auth_id, member);
    });
    members = Array.from(uniqueMembers.values());
    memberByPhone = new Map(members.map(member => [normalizePhone(member.phone), member]));

    $('notificationRecipient').innerHTML = '<option value="all">All active members (' + members.length + ')</option>' +
      members.map(member => `<option value="${esc(member.auth_id)}">${esc(member.name || member.phone)} · ${esc(member.phone)}</option>`).join('');
  }

  function exportCsv() {
    if (!lastReport) return;
    const rows = [
      ['RIHULA Financial Report'], ['From', lastReport.from], ['To', lastReport.to],
      ['Active members', lastReport.member_count], ['Contributions KSh', lastReport.contribution_total],
      ['Contribution records', lastReport.contribution_count], ['Withdrawals KSh', lastReport.withdrawal_total],
      ['Withdrawal records', lastReport.withdrawal_count], ['Net savings KSh', lastReport.net_savings],
      ['M-PESA confirmed', lastReport.mpesa_paid_count], ['M-PESA pending', lastReport.mpesa_pending_count],
      ['Pending withdrawal requests', lastReport.pending_withdrawal_requests]
    ];
    const csv = rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `RIHULA_Financial_Report_${lastReport.from}_${lastReport.to}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function sendNotification(event) {
    event.preventDefault();
    if (notificationSendInProgress) return;
    const recipient = $('notificationRecipient').value;
    const title = $('notificationTitle').value.trim();
    const message = $('notificationMessage').value.trim();
    if (!title || !message) return;

    // Final safeguard: never insert more than one notification per auth user.
    const targetRows = recipient === 'all'
      ? members.filter(member => member.auth_id)
      : members.filter(member => member.auth_id === recipient);
    const targets = Array.from(new Map(targetRows.map(member => [member.auth_id, member])).values());
    if (!targets.length) {
      $('notificationStatus').textContent = 'No eligible recipients found.';
      return;
    }

    const button = $('notificationForm').querySelector('button[type="submit"]');
    notificationSendInProgress = true;
    button.disabled = true;
    $('notificationStatus').textContent = 'Sending…';
    try {
      const { data: userData, error: userError } = await db.auth.getUser();
      if (userError || !userData?.user) throw new Error('Your administrator session has expired. Sign in again.');
      const payload = targets.map(member => ({
        recipient_auth_id: member.auth_id,
        title,
        message,
        category: 'general',
        created_by: userData.user.id
      }));
      const { error } = await db.from('notifications').insert(payload);
      if (error) throw error;

      // In-app records remain the source of truth. Push is a separate best-effort
      // delivery and must never undo or duplicate the saved notification rows.
      $('notificationTitle').value = '';
      $('notificationMessage').value = '';
      let pushStatus = 'Phone push could not be confirmed.';
      try {
        let accepted = 0;
        const failures = [];
        // Send individually because Webpushr custom-attribute delivery targets one Auth ID per request.
        // Small batches avoid flooding the provider when an administrator selects all members.
        for (let offset = 0; offset < targets.length; offset += 3) {
          const batch = targets.slice(offset, offset + 3);
          const results = await Promise.all(batch.map(async member => {
            const { data: pushData, error: pushError } = await db.functions.invoke('webpushr-send-to-member', {
              body: {
                target_auth_id: member.auth_id,
                title,
                message,
                target_url: new URL('member.html#historyScreen', window.location.href).href  
              }
            });
            if (pushError) {
              let detail = pushError.message || 'Webpushr request failed.';
              try {
                const responseBody = await pushError.context?.clone?.().json();
                if (responseBody?.error) detail = responseBody.error;
              } catch (_) {}
              return { ok: false, detail };
            }
            return pushData?.success ? { ok: true } : { ok: false, detail: pushData?.error || 'Webpushr did not accept the request.' };
          }));
          results.forEach(result => {
            if (result.ok) accepted++;
            else failures.push(result.detail);
          });
        }
        if (accepted === targets.length) {
          pushStatus = `Webpushr accepted push requests for ${accepted} member account(s). Delivery is not yet confirmed.`;
        } else if (accepted > 0) {
          pushStatus = `Webpushr accepted ${accepted} of ${targets.length} push request(s); ${failures.length} failed. First error: ${failures[0]}`;
        } else {
          pushStatus = 'Phone push not sent: ' + (failures[0] || 'check Webpushr secrets and Edge Functions.');
        }
      } catch (pushError) {
        console.warn('RIHULA in-app notification saved, but Webpushr push failed:', pushError);
        pushStatus = 'Phone push failed: ' + (pushError?.message || 'check the Webpushr Edge Function and secrets.');
      }
      $('notificationStatus').textContent =
        `In-app notification saved for ${targets.length} member${targets.length === 1 ? '' : 's'}. ${pushStatus}`;
    } finally {
      notificationSendInProgress = false;
      button.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('refreshFinance').addEventListener('click', () => {
      $('reportStatus').textContent = 'Refreshing…';
      loadMembers()
        .then(() => Promise.all([loadReport(), loadRequests(), loadRequestHistory(), loadAudit()]))
        .catch(error => alert(error.message));
    });
    $('runReport').addEventListener('click', () => loadReport().catch(error => $('reportStatus').textContent = error.message));
    $('exportReport').addEventListener('click', exportCsv);
    $('requestRows').addEventListener('click', event => {
      const button = event.target.closest('[data-review]');
      if (!button) return;
      button.disabled = true;
      review(button.dataset.id, button.dataset.review)
        .catch(error => alert(error.message))
        .finally(() => { button.disabled = false; });
    });
    $('notificationForm').addEventListener('submit', event => {
      sendNotification(event).catch(error => {
        $('notificationStatus').textContent = 'Could not send: ' + error.message;
      });
    });
    boot();
  });
})();
