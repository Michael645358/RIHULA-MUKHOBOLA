/* RIHULA Finance Engine
 * Single source of truth:
 * Net Savings = Contributions - Withdrawals
 *
 * Group totals/ranks use secure Supabase functions so members do not
 * need direct SELECT access to every member's financial rows.
 */
(function () {
  "use strict";

  const money = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const fmt = v => "KSh " + money(v).toLocaleString("en-KE", { maximumFractionDigits: 2 });

  function currentUser() {
    try {
      return JSON.parse(localStorage.getItem("loggedUser") || "null") || null;
    } catch (_) {
      return null;
    }
  }

  async function netFor(phone) {
    if (typeof window.waitForRihulaDb === "function") {
      await window.waitForRihulaDb();
    }

    const requestedPhone = String(phone || "").trim();
    if (!requestedPhone) throw new Error("Member phone number is required.");

    const { data, error } = await db.rpc("get_member_finance", {
      p_phone: requestedPhone
    });

    if (!error) {
      const row = Array.isArray(data) ? (data[0] || {}) : (data || {});
      return {
        contributions: money(row.contributions),
        withdrawals: money(row.withdrawals),
        net: money(row.net_savings)
      };
    }

    // Compatibility fallback for databases where the finance RPC has not
    // been deployed yet or still has the older parameter signature.
    const [cResult, wResult] = await Promise.all([
      db.from("contributions").select("amount").eq("member_phone", requestedPhone),
      db.from("withdrawals").select("amount").eq("member_phone", requestedPhone)
    ]);

    if (cResult.error) throw cResult.error;
    if (wResult.error) throw wResult.error;

    const contributions = (cResult.data || []).reduce((sum, row) => sum + money(row.amount), 0);
    const withdrawals = (wResult.data || []).reduce((sum, row) => sum + money(row.amount), 0);

    return {
      contributions,
      withdrawals,
      net: Math.max(contributions - withdrawals, 0)
    };
  }

  async function groupNet() {
    if (typeof window.waitForRihulaDb === "function") {
      await window.waitForRihulaDb();
    }

    const { data, error } = await db.rpc("get_group_finance");

    if (!error) {
      const row = Array.isArray(data) ? (data[0] || {}) : (data || {});
      return {
        contributions: money(row.contributions),
        withdrawals: money(row.withdrawals),
        net: money(row.net_savings)
      };
    }

    // Safe compatibility fallback for an older/missing finance RPC.
    const [cResult, wResult] = await Promise.all([
      db.from("contributions").select("amount"),
      db.from("withdrawals").select("amount")
    ]);

    if (cResult.error) throw cResult.error;
    if (wResult.error) throw wResult.error;

    const contributions = (cResult.data || []).reduce((sum, row) => sum + money(row.amount), 0);
    const withdrawals = (wResult.data || []).reduce((sum, row) => sum + money(row.amount), 0);

    return {
      contributions,
      withdrawals,
      net: Math.max(contributions - withdrawals, 0)
    };
  }


  window.rihulaFinance = { money, fmt, netFor, groupNet };

  // Give every ranked member a distinct position colour: #1 green, last red.
  // Every leaderboard position receives its own deterministic colour.
  // Rank #1 starts green; the final position ends red; intervening members
  // receive distinct hues across the spectrum (not shared colour bands).
  function rankPalette(rank, total) {
    const count = Math.max(1, Number(total) || 1);
    const position = Math.min(count, Math.max(1, Number(rank) || count));
    const ratio = count === 1 ? 0 : (position - 1) / (count - 1);
    const hue = 145 * (1 - ratio); // green -> yellow/orange -> red
    const h = hue.toFixed(3);
    const color = `hsl(${h} 78% 29%)`;
    const soft = `hsl(${h} 88% 89%)`;
    const border = `hsl(${h} 74% 52%)`;
    const gradient = `linear-gradient(135deg, hsl(${h} 88% 82%) 0%, hsl(${h} 92% 91%) 55%, hsl(${h} 100% 97%) 100%)`;
    const bar = `linear-gradient(90deg, hsl(${h} 82% 31%), hsl(${h} 88% 45%))`;
    return { color, soft, border, gradient, bar, hue: h, rank: position };
  }

  function paintRankCard(card, palette) {
    if (!card) return;
    card.classList.add('has-rank-color');
    card.dataset.memberRank = String(palette.rank);
    card.style.setProperty('background', palette.gradient, 'important');
    card.style.setProperty('border', `2px solid ${palette.border}`, 'important');
    card.style.setProperty('border-left', `7px solid ${palette.color}`, 'important');
    card.style.setProperty('box-shadow', `0 12px 30px ${palette.color}30`, 'important');
    card.style.setProperty('--member-rank-color', palette.color);
    card.style.setProperty('--member-rank-soft', palette.soft);
    card.style.setProperty('--member-rank-border', palette.border);
    card.style.setProperty('--member-rank-gradient', palette.bar);
    card.querySelectorAll('.summary-label, .summary-head h2, .summary-pill, h3, p, .summary-progress-row, .summary-progress-row span, .summary-progress-row strong').forEach(el => {
      el.style.setProperty('color', palette.color, 'important');
    });
    const pill = card.querySelector('.summary-pill');
    if (pill) {
      pill.style.setProperty('background', palette.soft, 'important');
      pill.style.setProperty('border', `1px solid ${palette.border}`, 'important');
    }
    const fill = card.querySelector('#progressFill');
    if (fill) fill.style.setProperty('background', palette.bar, 'important');
    const progress = card.querySelector('.summary-progress');
    if (progress) {
      progress.style.setProperty('background', `${palette.color}20`, 'important');
      progress.style.setProperty('border', `1px solid ${palette.border}70`, 'important');
    }
  }

  function applyMemberRankTheme(rank, total) {
    const palette = rankPalette(rank, total);
    paintRankCard(document.querySelector('#dashboardScreen .personal-summary-card'), palette);
    paintRankCard(document.querySelector('#dashboardScreen .dashboard-rank .rank-card'), palette);
    const savings = document.getElementById('mySavings');
    const rankValue = document.getElementById('myRank');
    if (savings) {
      savings.style.setProperty('color', palette.color, 'important');
      savings.style.setProperty('text-shadow', `0 1px 0 ${palette.soft}`, 'important');
    }
    if (rankValue) {
      rankValue.style.setProperty('color', palette.color, 'important');
      rankValue.style.setProperty('font-weight', '900', 'important');
    }
  }

  function rankCardMarkup(rank, total, content) {
    const palette = rankPalette(rank, total);
    return `<div class="leaderboard-card has-rank-color" style="--member-rank-color:${palette.color};--member-rank-soft:${palette.soft};--member-rank-border:${palette.border};background:${palette.gradient};border:1.5px solid ${palette.border};border-left:5px solid ${palette.color};box-shadow:0 8px 22px ${palette.color}22">${content}</div>`;
  }

  // Member dashboard: member net savings and group net savings.
  window.loadSavingsStats = async function (phone) {
    try {
      await window.waitForRihulaDb();
    } catch (error) {
      console.warn("RIHULA: Finance database not ready.", error.message);
      return;
    }

    try {
      const result = await netFor(phone);
      const user = currentUser() || {};
      const goal = Number(user.goal || 5000);
      const percent = goal > 0 ? Math.min(100, Math.round(result.net / goal * 100)) : 0;

      const savings = document.getElementById("mySavings");
      if (savings) savings.textContent = fmt(result.net);

      const goalAmount = document.getElementById("goalAmount");
      if (goalAmount) goalAmount.textContent = `${fmt(result.net)} / ${fmt(goal)}`;

      const progressText = document.getElementById("progressText");
      if (progressText) progressText.textContent = percent + "%";

      const fill = document.getElementById("progressFill");
      if (fill) fill.style.width = percent + "%";

      const group = await groupNet();
      const groupSavings = document.getElementById("groupSavings");
      if (groupSavings) groupSavings.textContent = fmt(group.net);
    } catch (e) {
      console.warn("RIHULA finance: member savings fallback failed", e);
    }
  };

  // Member rank uses NET savings, including withdrawals.
  window.loadMyRank = async function () {
    try {
      await window.waitForRihulaDb();
    } catch (error) {
      console.warn("RIHULA: Finance database not ready.", error.message);
      return;
    }

    const user = currentUser();

    const el =
        document.getElementById("myRank");

    if (!user || !user.phone || !el) {
        return;
    }

    try {

        const { data, error } =
            await db.rpc(
                "get_member_rank",
                {
                  p_phone: String(user.phone)
                }
            );

        if (error) {
            throw error;
        }

        let rank = Number(data || 0);
        if (!Number.isFinite(rank) || rank < 1) rank = 0;
        let totalMembers = Math.max(rank, 1);
        try {
          const { data: leaderboardRows, error: leaderboardError } = await db.rpc("get_finance_leaderboard");
          if (!leaderboardError && Array.isArray(leaderboardRows) && leaderboardRows.length) {
            totalMembers = leaderboardRows.length;
          }
        } catch (paletteError) {
          console.warn("RIHULA rank colours: could not count leaderboard members", paletteError);
        }
        if (rank > 0) applyMemberRankTheme(rank, totalMembers);
        el.textContent =
            rank > 0
                ? "#" + rank
                : "Unranked";

        // Load achievements using the same
        // personal net savings value.
        try {

            const finance =
                await window.rihulaFinance.netFor(
                    user.phone
                );

            window.renderAchievements?.(
                finance.net,
                rank
            );

        } catch (achievementError) {

            console.warn(
                "Achievement refresh failed:",
                achievementError
            );

        }

    } catch (error) {

        console.error(
            "RIHULA rank error:",
            error
        );

        el.textContent =
            "Unranked";
    }
};

  // Group goal uses NET savings, so withdrawals reduce progress immediately.
  window.loadGroupGoal = async function () {
    try {
      const { data: settings, error: settingsError } = await db
        .from("settings").select("group_goal").eq("id", 1).single();
      if (settingsError) throw settingsError;

      const goal = money(settings.group_goal);
      const group = await groupNet();
      const collected = group.net;
      const remaining = Math.max(goal - collected, 0);
      const percent = goal > 0 ? Math.round(collected / goal * 100) : 0;
      const width = Math.min(percent, 100);

      const values = {
        groupGoal: fmt(goal),
        groupCollected: fmt(collected),
        groupRemaining: fmt(remaining),
        groupPercent: percent + "% Complete",
        groupGoalAmount: fmt(goal),
        groupGoalCollected: fmt(collected),
        groupGoalRemaining: fmt(remaining),
        groupGoalPercent: percent + "%",
        groupGoalComplete: percent + "% Complete"
      };

      Object.keys(values).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = values[id];
      });

      ["groupProgress", "groupGoalProgress"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.width = width + "%";
      });
    } catch (e) {
      console.error("RIHULA finance: group goal failed", e);
    }
  };

  // Admin dashboard total savings uses NET savings.
  window.loadDashboardStats = async function () {
    try {
      const { count, error: countError } = await db
        .from("members").select("*", { count: "exact", head: true });
      if (!countError) {
        const el = document.getElementById("totalMembers");
        if (el) el.textContent = count || 0;
      }

      const { count: pending, error: pendingError } = await db
        .from("members").select("*", { count: "exact", head: true }).eq("status", "pending");
      if (!pendingError) {
        const el = document.getElementById("pendingMembers");
        if (el) el.textContent = pending || 0;
      }

      const group = await groupNet();
      const el = document.getElementById("totalSavings");
      if (el) el.textContent = fmt(group.net);
    } catch (e) {
      console.error("RIHULA finance: admin stats failed", e);
    }
  };

  window.loadGroupSavings = async function () {
    try {
      const group = await groupNet();
      ["adminGroupSavings", "totalSavings", "groupSavings"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = fmt(group.net);
      });
    } catch (e) {
      console.error("RIHULA finance: group savings failed", e);
    }
  };

  // Leaderboard uses net savings after withdrawals.
  window.loadLeaderboard = async function () {
    const container = document.getElementById("leaderboardContainer");
    if (!container) return;

    try {
      const { data, error } = await db.rpc("get_finance_leaderboard");
      if (error) throw error;

      const rankings = (data || []).map(row => ({
        name: row.member_name || "Member",
        total: money(row.net_savings),
        rank: Number(row.member_rank || 0)
      }));

      container.innerHTML = rankings.length ? rankings.map((m, index) => {
        const rank = m.rank || index + 1;
        const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : "#" + rank;
        return rankCardMarkup(rank, rankings.length, `<h3 style="color:var(--member-rank-color)">${medal} ${escapeHtml(m.name)}</h3><p style="color:var(--member-rank-color)">${fmt(m.total)}</p>`);
      }).join("") : "<p>No members found.</p>";
    } catch (e) {
      console.error("RIHULA finance: leaderboard failed", e);
      container.innerHTML = "<p>Unable to load leaderboard.</p>";
    }
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
    }[c]));
  }

  window.getAchievements = function (net, rank) {
    const n = money(net);
    const r = Number(rank || 0);
    const list = [];
    if (n >= 1000) list.push({icon:"🌱", title:"First KSh 1,000", text:"You have saved at least KSh 1,000."});
    if (n >= 5000) list.push({icon:"⭐", title:"KSh 5,000 Saver", text:"You reached KSh 5,000 in net savings."});
    if (n >= 10000) list.push({icon:"💎", title:"KSh 10,000 Champion", text:"You reached KSh 10,000 in net savings."});
    if (n >= 25000) list.push({icon:"🏅", title:"KSh 25,000 Builder", text:"You reached KSh 25,000 in net savings."});
    if (r === 1) list.push({icon:"🥇", title:"#1 Leader", text:"You are currently the top net saver."});
    else if (r === 2) list.push({icon:"🥈", title:"#2 Leader", text:"You are currently second on the leaderboard."});
    else if (r === 3) list.push({icon:"🥉", title:"#3 Leader", text:"You are currently third on the leaderboard."});
    return list;
  };

  window.renderAchievements = function (net, rank, containerId) {
    const el = document.getElementById(containerId || "achievementsContainer");
    if (!el) return;
    const list = window.getAchievements(net, rank);
    el.innerHTML = list.length ? list.map(a => `<div class="achievement-item"><span class="achievement-icon">${a.icon}</span><div><strong>${escapeHtml(a.title)}</strong><p>${escapeHtml(a.text)}</p></div></div>`).join("") : `<div class="achievement-empty">Keep saving to unlock your first achievement. 🚀</div>`;
  };

  // Refresh all finance-related UI after a withdrawal/contribution.
  window.refreshRihulaFinance = async function () {
    const user = currentUser();
    await Promise.allSettled([
      window.loadDashboardStats?.(),
      window.loadGroupSavings?.(),
      window.loadLeaderboard?.(),
      user ? window.loadSavingsStats?.(user.phone) : Promise.resolve(),
      user ? window.loadMyRank?.() : Promise.resolve(),
      window.loadGroupGoal?.()
    ]);
  };

  window.addEventListener("load", () => {
    setTimeout(() => window.refreshRihulaFinance(), 50);
  });
})();
