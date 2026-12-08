/* RIHULA Personal Contribution Ledger
 * This ledger is intentionally separate from public/group contributions.
 * Members can submit pending entries; only RIHULA admins can verify them.
 */
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const fmt = value => "KSh " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
  const kenyaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

  async function currentMember() {
    if (typeof window.waitForRihulaDb === "function") await window.waitForRihulaDb();
    if (!window.db) throw new Error("The RIHULA database is not ready. Refresh and try again.");
    const { data, error } = await window.db.auth.getUser();
    if (error || !data?.user) throw new Error("Please sign in again to use your personal collection.");
    const stored = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
    return { id: data.user.id, phone: String(stored.phone || "").trim() };
  }

  function collectionDay(dateValue) {
    // Parse a YYYY-MM-DD date as UTC noon to avoid device timezone drift.
    const d = new Date(String(dateValue).slice(0, 10) + "T12:00:00Z");
    const day = d.getUTCDay(); // Sunday=0
    return (day === 0 || day <= 3) ? "Wednesday" : "Saturday";
  }

  function currentCollectionDate(dayName) {
    const today = kenyaToday();
    const [y, m, d] = today.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12));
    const day = date.getUTCDay();
    const delta = dayName === "Wednesday"
      ? (day === 0 ? 3 : (3 - day))
      : (day === 0 ? 6 : (6 - day));
    date.setUTCDate(date.getUTCDate() + delta);
    return date.toISOString().slice(0, 10);
  }

  async function rowsForMember() {
    const member = await currentMember();
    const { data, error } = await window.db
      .from("personal_contributions")
      .select("id, amount, contribution_date, payment_method, reference, notes, status, created_at, verified_at")
      .eq("member_auth_id", member.id)
      .order("contribution_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  window.rihulaLoadPersonalContributionSummary = async function () {
    const wednesdayEl = $("personalWednesdayTotal");
    const saturdayEl = $("personalSaturdayTotal");
    const allTimeEl = $("personalAllTimeTotal");
    const pendingEl = $("personalPendingTotal");
    const updatedEl = $("personalCollectionUpdated");
    try {
      const rows = await rowsForMember();
      const wedDate = currentCollectionDate("Wednesday");
      const satDate = currentCollectionDate("Saturday");
      let wed = 0, sat = 0, verified = 0, pending = 0;
      rows.forEach(row => {
        const amount = Number(row.amount || 0);
        if (row.status === "verified") {
          verified += amount;
          const cycle = collectionDay(row.contribution_date);
          if (cycle === "Wednesday" && currentCollectionDate("Wednesday") === wedDate) {
            // Count only the current Sunday–Wednesday cycle.
            const date = String(row.contribution_date).slice(0, 10);
            const start = new Date(wedDate + "T12:00:00Z"); start.setUTCDate(start.getUTCDate() - 3);
            if (date >= start.toISOString().slice(0, 10) && date <= wedDate) wed += amount;
          }
          if (cycle === "Saturday") {
            const date = String(row.contribution_date).slice(0, 10);
            const start = new Date(satDate + "T12:00:00Z"); start.setUTCDate(start.getUTCDate() - 2);
            if (date >= start.toISOString().slice(0, 10) && date <= satDate) sat += amount;
          }
        } else if (row.status === "pending") pending += amount;
      });
      if (wednesdayEl) wednesdayEl.textContent = fmt(wed);
      if (saturdayEl) saturdayEl.textContent = fmt(sat);
      if (allTimeEl) allTimeEl.textContent = fmt(verified);
      if (pendingEl) pendingEl.textContent = fmt(pending);
      if (updatedEl) updatedEl.textContent = "Updated " + new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit" }).format(new Date()) + " · confirmed entries only";
      return rows;
    } catch (error) {
      console.error("RIHULA personal ledger summary:", error);
      if (updatedEl) updatedEl.textContent = error.message || "Could not load your personal collection. Run the setup SQL and refresh.";
      [wednesdayEl, saturdayEl, allTimeEl, pendingEl].forEach(el => { if (el) el.textContent = "—"; });
      return [];
    }
  };

  window.openPersonalContributionForm = function () {
    const form = $("personalContributionForm");
    if (!form) return;
    if ($("personalContributionDate") && !$("personalContributionDate").value) $("personalContributionDate").value = kenyaToday();
    form.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  window.closePersonalContributionForm = function () {
    const form = $("personalContributionForm");
    if (form) form.hidden = true;
  };

  window.submitPersonalContribution = async function (event) {
    event.preventDefault();
    const button = $("personalContributionSubmit");
    const status = $("personalContributionFormStatus");
    const amount = Number($("personalContributionAmount")?.value || 0);
    const date = $("personalContributionDate")?.value || kenyaToday();
    const method = $("personalContributionMethod")?.value || "cash";
    const reference = String($("personalContributionReference")?.value || "").trim();
    const notes = String($("personalContributionNotes")?.value || "").trim();
    if (!Number.isFinite(amount) || amount < 50 || amount > 10000000) {
      if (status) status.textContent = "Enter an amount between KSh 50 and KSh 10,000,000.";
      return;
    }
    if (date > kenyaToday()) {
      if (status) status.textContent = "Contribution date cannot be in the future.";
      return;
    }
    try {
      if (button) { button.disabled = true; button.textContent = "Submitting…"; }
      if (status) status.textContent = "Submitting your entry securely…";
      const member = await currentMember();
      if (!member.phone) throw new Error("Your member phone number is missing. Sign out and sign in again.");
      const { error } = await window.db.from("personal_contributions").insert({
        member_auth_id: member.id,
        member_phone: member.phone,
        amount,
        contribution_date: date,
        payment_method: method,
        reference: reference || null,
        notes: notes || null,
        status: "pending"
      });
      if (error) throw error;
      if (status) status.textContent = "Submitted. Your entry is pending admin verification and is not yet included in confirmed savings.";
      $("personalContributionForm").reset();
      $("personalContributionDate").value = kenyaToday();
      await window.loadPersonalCollectionSummary();
      await window.loadPersonalContributionHistory();
    } catch (error) {
      console.error("RIHULA personal contribution submit:", error);
      if (status) status.textContent = error.message || "Could not submit your contribution.";
    } finally {
      if (button) { button.disabled = false; button.textContent = "Submit for verification"; }
    }
  };

  window.loadPersonalContributionHistory = async function () {
    const container = $("personalContributionHistory");
    if (!container) return;
    container.innerHTML = "<p>Loading your personal records…</p>";
    try {
      const rows = await rowsForMember();
      if (!rows.length) { container.innerHTML = "<p>No personal contribution records yet. Use Record to add your first entry.</p>"; return; }
      container.innerHTML = rows.map(row => {
        const status = String(row.status || "pending");
        const date = new Date(String(row.contribution_date).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "short", year: "numeric" });
        const method = String(row.payment_method || "other").toUpperCase();
        const extra = [method, row.reference ? "Ref: " + row.reference : "", row.notes || ""].filter(Boolean).join(" · ");
        return `<article class="personal-history-row"><div><strong>${fmt(row.amount)}</strong><small>${date} · ${collectionDay(row.contribution_date)} collection</small><small>${escapeHtml(extra)}</small></div><span class="personal-history-status ${status}">${status}</span></article>`;
      }).join("");
    } catch (error) {
      console.error("RIHULA personal history:", error);
      container.innerHTML = `<p>${escapeHtml(error.message || "Could not load personal history. Run the setup SQL first.")}</p>`;
    }
  };

  function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  document.addEventListener("DOMContentLoaded", () => {
    if ($("personalContributionDate")) $("personalContributionDate").value = kenyaToday();
    window.loadPersonalCollectionSummary();
    window.loadPersonalContributionHistory();
  });
  window.addEventListener("focus", () => { window.loadPersonalCollectionSummary(); window.loadPersonalContributionHistory(); });
  if (window.db) {
    try {
      window.db.channel("rihula-personal-ledger-live").on("postgres_changes", { event: "*", schema: "public", table: "personal_contributions" }, () => {
        window.loadPersonalCollectionSummary(); window.loadPersonalContributionHistory();
      }).subscribe();
    } catch (error) { console.warn("Personal ledger realtime not enabled:", error); }
  }
})();
