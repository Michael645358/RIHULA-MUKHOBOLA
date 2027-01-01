function renderContributionDaySummary(summary) {
    const wednesday = Number(summary?.wednesday_collected || 0);
    const saturday = Number(summary?.saturday_collected || 0);

    const wednesdayEl = document.getElementById("wednesdayAmount");
    const saturdayEl = document.getElementById("saturdayAmount");

    if (wednesdayEl) {
        wednesdayEl.innerText = "KSh " + wednesday.toLocaleString("en-KE") + " collected";
    }
    if (saturdayEl) {
        saturdayEl.innerText = "KSh " + saturday.toLocaleString("en-KE") + " collected";
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function showContribute() {
    openMemberScreen("contributeScreen");
}


function showGroupGoal() {
    openMemberScreen("groupGoalScreen");
    // Refresh the server-side group calculation every time the screen opens.
    loadGroupGoal();
}


function getContributionCollectionDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    const day = date.getDay(); // Sun=0 ... Sat=6

    // Requested RIHULA collection cycles:
    // Thursday, Friday and Saturday belong to Saturday.
    // Sunday, Monday, Tuesday and Wednesday belong to Wednesday.
    const daysUntilCollection = day >= 4 ? 6 - day : 3 - day;

    const collectionDate = new Date(date);
    collectionDate.setDate(collectionDate.getDate() + daysUntilCollection);
    collectionDate.setHours(0, 0, 0, 0);
    return collectionDate;
}

function formatContributionCollectionDate(value) {
    const date = getContributionCollectionDate(value);
    return date
        ? date.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
        : "";
}

// Display the actual transaction timestamp in Kenya time on member history.
// Keep the separate collection-date helper above for contribution scheduling.
function formatActualContributionDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat("en-KE", {
        timeZone: "Africa/Nairobi",
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    }).format(date);
}

async function loadContributionHistory(phone) {
    const container = document.getElementById("historyOnlyContainer");
    if (!container) return;

    try {
        const memberPhone = String(phone || "").trim();
        if (!memberPhone) throw new Error("Member phone number is missing.");

        const [contributionResult, withdrawalResult] = await Promise.all([
            db.from("contributions")
                .select("id, amount, created_at")
                .eq("member_phone", memberPhone),
            db.from("withdrawals")
                .select("id, amount, reason, created_at")
                .eq("member_phone", memberPhone)
        ]);

        if (contributionResult.error) throw contributionResult.error;
        if (withdrawalResult.error) throw withdrawalResult.error;

        const history = [];
        (contributionResult.data || []).forEach(item => {
            history.push({
                id: item.id,
                reference: "RIH-C-" + (item.id != null ? item.id : new Date(item.created_at || Date.now()).getTime()),
                type: "contribution",
                amount: Number(item.amount || 0),
                reason: "Savings contribution",
                created_at: item.created_at,
                collection_date: getContributionCollectionDate(item.created_at)
            });
        });
        (withdrawalResult.data || []).forEach(item => {
            history.push({
                id: item.id,
                reference: "RIH-W-" + (item.id != null ? item.id : new Date(item.created_at || Date.now()).getTime()),
                type: "withdrawal",
                amount: Number(item.amount || 0),
                reason: item.reason || "Savings withdrawal",
                created_at: item.created_at,
                collection_date: null
            });
        });

        history.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        const totalContributions = history.filter(x => x.type === "contribution")
            .reduce((sum, x) => sum + x.amount, 0);
        const totalWithdrawals = history.filter(x => x.type === "withdrawal")
            .reduce((sum, x) => sum + x.amount, 0);
        const netSavings = totalContributions - totalWithdrawals;

        container.replaceChildren();

        const summary = document.createElement("section");
        summary.className = "r3-finance-summary";
        const summaryTitle = document.createElement("div");
        summaryTitle.className = "r3-finance-summary-title";
        summaryTitle.textContent = "Your savings overview";
        summary.appendChild(summaryTitle);

        const metrics = document.createElement("div");
        metrics.className = "r3-finance-metrics";
        [
            ["Contributions", totalContributions, "positive"],
            ["Withdrawals", totalWithdrawals, "negative"],
            ["Net savings", netSavings, "balance"]
        ].forEach(([label, amount, tone]) => {
            const metric = document.createElement("div");
            metric.className = "r3-finance-metric " + tone;
            const caption = document.createElement("span");
            caption.textContent = label;
            const value = document.createElement("strong");
            value.textContent = "KSh " + Number(amount).toLocaleString("en-KE", { maximumFractionDigits: 2 });
            metric.append(caption, value);
            metrics.appendChild(metric);
        });
        summary.appendChild(metrics);
        container.appendChild(summary);

        const listHeading = document.createElement("div");
        listHeading.className = "r3-history-heading";
        const heading = document.createElement("h3");
        heading.textContent = "Transaction history";
        const count = document.createElement("span");
        count.textContent = history.length + (history.length === 1 ? " record" : " records");
        listHeading.append(heading, count);
        container.appendChild(listHeading);

        if (!history.length) {
            const empty = document.createElement("div");
            empty.className = "r3-history-empty";
            empty.textContent = "No savings activity yet. Your confirmed contributions and withdrawals will appear here.";
            container.appendChild(empty);
            return;
        }

        history.forEach(item => {
            const card = document.createElement("article");
            card.className = "r3-transaction-card " + item.type;

            const icon = document.createElement("div");
            icon.className = "r3-transaction-icon";
            icon.textContent = item.type === "contribution" ? "+" : "−";
            icon.setAttribute("aria-hidden", "true");

            const details = document.createElement("div");
            details.className = "r3-transaction-details";
            const title = document.createElement("strong");
            title.textContent = item.type === "contribution" ? "Contribution" : "Withdrawal";
            const reason = document.createElement("span");
            reason.textContent = item.reason;
            const meta = document.createElement("small");
            const dateValue = item.type === "contribution"
                ? formatActualContributionDate(item.created_at)
                : (item.created_at
                    ? new Intl.DateTimeFormat("en-KE", {
                        timeZone: "Africa/Nairobi",
                        weekday: "long",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true
                    }).format(new Date(item.created_at))
                    : "Date unavailable");
            meta.textContent = dateValue + " · Ref: " + item.reference;
            details.append(title, reason, meta);

            const amount = document.createElement("strong");
            amount.className = "r3-transaction-amount";
            amount.textContent = (item.type === "contribution" ? "+ " : "− ") +
                "KSh " + item.amount.toLocaleString("en-KE", { maximumFractionDigits: 2 });

            const receiptButton = document.createElement("button");
            receiptButton.type = "button";
            receiptButton.className = "r3-transaction-receipt";
            receiptButton.textContent = "Receipt ↓";
            receiptButton.addEventListener("click", () => downloadRihulaTransactionReceipt({
                memberName: (JSON.parse(localStorage.getItem("loggedUser") || "null") || {}).name || "Member",
                memberPhone,
                reference: item.reference,
                type: item.type,
                amount: item.amount,
                date: item.created_at,
                description: item.reason,
                status: "Recorded in RIHULA"
            }));

            const right = document.createElement("div");
            right.className = "r3-transaction-right";
            right.append(amount, receiptButton);
            card.append(icon, details, right);
            container.appendChild(card);
        });
    } catch (error) {
        console.error("Savings history error:", error);
        container.textContent = "Unable to load your transaction history. Please refresh and try again.";
    }
}

function downloadRihulaTransactionReceipt(record) {
    if (!record || !record.reference || !Number.isFinite(Number(record.amount))) {
        if (typeof showPopup === "function") showPopup("Receipt details are unavailable.", "error");
        return;
    }
    const date = record.date ? new Date(record.date) : new Date();
    const lines = [
        "RIHULA MUKHOBOLA ASSOCIATION",
        "MEMBER TRANSACTION RECORD",
        "----------------------------------------",
        "Transaction reference: " + record.reference,
        "Member: " + (record.memberName || "Member"),
        "Member phone: " + (record.memberPhone || "Not available"),
        "Transaction type: " + (record.type === "withdrawal" ? "Withdrawal" : "Contribution"),
        "Description: " + (record.description || "Member savings transaction"),
        "Amount: KSh " + Number(record.amount).toLocaleString("en-KE", { maximumFractionDigits: 2 }),
        "Date: " + (Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString("en-GB")),
        "Record status: " + (record.status || "Recorded in RIHULA"),
        "",
        "This document confirms the transaction record stored in RIHULA.",
        "For M-PESA confirmation, use the Safaricom M-PESA message/receipt.",
        "----------------------------------------",
        "RIHULA MUKHOBOLA"
    ];
    const blob = createSimplePdf(lines, "RIHULA TRANSACTION RECEIPT");
    const safeRef = String(record.reference).replace(/[^a-z0-9_-]/gi, "_");
    saveStatementPdf(blob, "RIHULA_Receipt_" + safeRef + ".pdf", null);
}

function downloadLastRihulaMpesaReceipt() {
    const record = window.__rihulaLastConfirmedMpesaReceipt;
    if (!record) {
        if (typeof showPopup === "function") showPopup("No confirmed M-PESA receipt is available yet.", "error");
        return;
    }
    downloadRihulaTransactionReceipt(record);
}

async function loadSavingsStats(phone) {

    try {
        const requestedPhone = String(phone || "").trim();

        if (!requestedPhone) return;

        let contributions = 0;
        let withdrawals = 0;
        let usedRpc = false;

        // Primary source: secure member finance function.
        const { data, error } = await db.rpc(
            "get_member_finance",
            { p_phone: requestedPhone }
        );

        if (!error) {
            const row = Array.isArray(data) ? (data[0] || {}) : (data || {});
            contributions = Number(row.contributions || 0);
            withdrawals = Number(row.withdrawals || 0);
            usedRpc = true;
        } else {
            // Some deployments do not yet have the RPC in PostgREST's schema
            // cache. That is a compatibility condition, not a member-facing
            // JavaScript error, so use the personal-row fallback quietly.
            const rpcMissing =
                error &&
                (error.code === "PGRST202" ||
                 /schema cache/i.test(error.message || "") ||
                 /get_member_finance/i.test(error.message || ""));

            if (!rpcMissing) {
                console.warn("get_member_finance failed; using personal row fallback:", error.message);
            }

            // Fallback for projects where the RPC has not yet been deployed.
            const [cResult, wResult] = await Promise.all([
                db.from("contributions")
                    .select("member_phone, amount")
                    .eq("member_phone", requestedPhone),
                db.from("withdrawals")
                    .select("member_phone, amount")
                    .eq("member_phone", requestedPhone)
            ]);

            if (cResult.error) throw cResult.error;
            if (wResult.error) throw wResult.error;

            contributions = (cResult.data || []).reduce(
                (sum, row) => sum + Number(row.amount || 0),
                0
            );

            withdrawals = (wResult.data || []).reduce(
                (sum, row) => sum + Number(row.amount || 0),
                0
            );
        }

        const currentSavings = Math.max(
            contributions - withdrawals,
            0
        );

        const mySavings = document.getElementById("mySavings");

        if (mySavings) {
            mySavings.textContent =
                "KSh " + currentSavings.toLocaleString("en-KE");
        }

        const user =
            JSON.parse(localStorage.getItem("loggedUser") || "{}");

        const goal = Number(user.goal || 5000);

        const percent = goal > 0
            ? Math.min(
                100,
                Math.round((currentSavings / goal) * 100)
            )
            : 0;

        const goalAmount = document.getElementById("goalAmount");
        if (goalAmount) {
            goalAmount.textContent =
                "KSh " + currentSavings.toLocaleString("en-KE") +
                " / KSh " + goal.toLocaleString("en-KE");
        }

        const progressText = document.getElementById("progressText");
        if (progressText) {
            progressText.textContent = percent + "%";
        }

        const progressFill = document.getElementById("progressFill");
        if (progressFill) {
            progressFill.style.width = percent + "%";
        }
        const moneyLabel = value => "KSh " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
        const currentNode = document.getElementById("profileCurrentSavings");
        const remainingNode = document.getElementById("profileGoalRemaining");
        const goalFill = document.getElementById("profileGoalProgressFill");
        const goalPercent = document.getElementById("profileGoalProgressText");
        const goalTarget = document.getElementById("profileGoalTargetText");
        if (currentNode) currentNode.textContent = moneyLabel(currentSavings);
        if (remainingNode) remainingNode.textContent = moneyLabel(Math.max(goal - currentSavings, 0));
        if (goalFill) goalFill.style.width = percent + "%";
        if (goalPercent) goalPercent.textContent = percent + "% completed";
        if (goalTarget) goalTarget.textContent = "Target: " + moneyLabel(goal);

        console.log("RIHULA PERSONAL SAVINGS", {
            phone: requestedPhone,
            contributions,
            withdrawals,
            savings: currentSavings,
            source: usedRpc ? "get_member_finance" : "fallback"
        });

    } catch (error) {
        console.error("Personal savings update error:", error);
        // Keep the last valid value on screen instead of replacing it with 0.
    }
}

async function loadSavingsIntelligence(phone) {
    const metricsContainer = document.getElementById("savingsInsightMetrics");
    const chartContainer = document.getElementById("savingsMonthlyChart");
    if (!metricsContainer || !chartContainer) return;

    const memberPhone = String(phone || "").trim();
    if (!memberPhone || !window.db) return;

    try {
        const now = new Date();
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        const queryStart = yearStart < twelveMonthsAgo ? yearStart : twelveMonthsAgo;
        const queryStartIso = queryStart.toISOString();

        const [contributionResult, withdrawalResult] = await Promise.all([
            db.from("contributions")
                .select("amount, created_at")
                .eq("member_phone", memberPhone)
                .gte("created_at", queryStartIso)
                .lte("created_at", now.toISOString()),
            db.from("withdrawals")
                .select("amount, created_at")
                .eq("member_phone", memberPhone)
                .gte("created_at", queryStartIso)
                .lte("created_at", now.toISOString())
        ]);

        if (contributionResult.error) throw contributionResult.error;
        if (withdrawalResult.error) throw withdrawalResult.error;

        const contributions = (contributionResult.data || []).map(row => ({
            amount: Number(row.amount || 0),
            date: row.created_at ? new Date(row.created_at) : null,
            type: "contribution"
        })).filter(row => row.date && !Number.isNaN(row.date.getTime()) && Number.isFinite(row.amount));
        const withdrawals = (withdrawalResult.data || []).map(row => ({
            amount: Number(row.amount || 0),
            date: row.created_at ? new Date(row.created_at) : null,
            type: "withdrawal"
        })).filter(row => row.date && !Number.isNaN(row.date.getTime()) && Number.isFinite(row.amount));

        const allRecords = contributions.concat(withdrawals);
        const sameMonth = date => date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
        const thisMonthContributions = contributions.filter(row => sameMonth(row.date)).reduce((sum, row) => sum + row.amount, 0);
        const thisMonthWithdrawals = withdrawals.filter(row => sameMonth(row.date)).reduce((sum, row) => sum + row.amount, 0);
        const yearContributions = contributions.filter(row => row.date.getFullYear() === now.getFullYear()).reduce((sum, row) => sum + row.amount, 0);
        const yearWithdrawals = withdrawals.filter(row => row.date.getFullYear() === now.getFullYear()).reduce((sum, row) => sum + row.amount, 0);
        const elapsedMonths = now.getMonth() + 1;
        const monthlyAverage = yearContributions / elapsedMonths;
        const thisMonthNet = thisMonthContributions - thisMonthWithdrawals;
        const yearNet = yearContributions - yearWithdrawals;
        const money = value => "KSh " + Number(value).toLocaleString("en-KE", { maximumFractionDigits: 2 });

        metricsContainer.replaceChildren();
        [
            ["This month net", thisMonthNet, thisMonthNet < 0 ? "negative" : "positive"],
            ["Year-to-date net", yearNet, yearNet < 0 ? "negative" : "positive"],
            ["Avg. monthly contributions", monthlyAverage, "neutral"]
        ].forEach(([label, amount, tone]) => {
            const card = document.createElement("div");
            card.className = "r4-insight-metric " + tone;
            const caption = document.createElement("span");
            caption.textContent = label;
            const value = document.createElement("strong");
            value.textContent = money(amount);
            card.append(caption, value);
            metricsContainer.appendChild(card);
        });

        const months = [];
        for (let offset = 5; offset >= 0; offset--) {
            const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            months.push({
                year: date.getFullYear(),
                month: date.getMonth(),
                label: date.toLocaleDateString("en-KE", { month: "short" }),
                contributions: 0,
                withdrawals: 0
            });
        }
        allRecords.forEach(record => {
            const month = months.find(item => item.year === record.date.getFullYear() && item.month === record.date.getMonth());
            if (!month) return;
            if (record.type === "contribution") month.contributions += record.amount;
            else month.withdrawals += record.amount;
        });

        const maxValue = Math.max(1, ...months.flatMap(month => [month.contributions, month.withdrawals]));
        chartContainer.replaceChildren();
        months.forEach(month => {
            const group = document.createElement("div");
            group.className = "r4-month-column";
            const bars = document.createElement("div");
            bars.className = "r4-month-bars";
            const contributionBar = document.createElement("div");
            contributionBar.className = "r4-month-bar contribution";
            contributionBar.style.height = Math.max(month.contributions > 0 ? 4 : 0, (month.contributions / maxValue) * 100) + "%";
            contributionBar.title = "Contributions: " + money(month.contributions);
            contributionBar.setAttribute("aria-label", "Contributions " + money(month.contributions));
            const withdrawalBar = document.createElement("div");
            withdrawalBar.className = "r4-month-bar withdrawal";
            withdrawalBar.style.height = Math.max(month.withdrawals > 0 ? 4 : 0, (month.withdrawals / maxValue) * 100) + "%";
            withdrawalBar.title = "Withdrawals: " + money(month.withdrawals);
            withdrawalBar.setAttribute("aria-label", "Withdrawals " + money(month.withdrawals));
            bars.append(contributionBar, withdrawalBar);
            const label = document.createElement("span");
            label.className = "r4-month-label";
            label.textContent = month.label;
            group.append(bars, label);
            chartContainer.appendChild(group);
        });

        const summary = document.createElement("div");
        summary.className = "r4-chart-summary";
        summary.textContent = "This month: " + money(thisMonthContributions) + " contributed · " + money(thisMonthWithdrawals) + " withdrawn.";
        chartContainer.appendChild(summary);
    } catch (error) {
        console.warn("RIHULA savings insights unavailable:", error);
        metricsContainer.replaceChildren();
        const message = document.createElement("p");
        message.className = "r4-chart-loading";
        message.textContent = "Savings insights are temporarily unavailable. Your existing savings balance is unchanged.";
        metricsContainer.appendChild(message);
        chartContainer.replaceChildren();
        const chartMessage = document.createElement("p");
        chartMessage.className = "r4-chart-loading";
        chartMessage.textContent = "Monthly activity could not be loaded right now.";
        chartContainer.appendChild(chartMessage);
    }
}

async function downloadSavingsAnnualReport() {
    const user = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
    if (!user.phone) {
        if (typeof showPopup === "function") showPopup("Unable to identify your member account.", "error");
        return;
    }

    const isPwa = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    let pwaWindow = null;
    if (isPwa) pwaWindow = window.open("about:blank", "_blank");

    try {
        const year = new Date().getFullYear();
        // Use local calendar-year boundaries, then query the member's own rows.
        const yearStart = new Date(year, 0, 1).toISOString();
        const nextYearStart = new Date(year + 1, 0, 1).toISOString();
        const [contributionResult, withdrawalResult] = await Promise.all([
            db.from("contributions").select("id, amount, created_at").eq("member_phone", String(user.phone)).gte("created_at", yearStart).lt("created_at", nextYearStart).order("created_at", { ascending: true }),
            db.from("withdrawals").select("id, amount, reason, created_at").eq("member_phone", String(user.phone)).gte("created_at", yearStart).lt("created_at", nextYearStart).order("created_at", { ascending: true })
        ]);
        if (contributionResult.error) throw contributionResult.error;
        if (withdrawalResult.error) throw withdrawalResult.error;

        const monthRows = Array.from({ length: 12 }, (_, month) => ({ month, contributions: 0, withdrawals: 0 }));
        const transactions = [
            ...(contributionResult.data || []).map(row => ({
                id: row.id, type: "Contribution", amount: Number(row.amount || 0),
                date: row.created_at, displayDate: getContributionCollectionDate(row.created_at) || row.created_at,
                reference: "RIH-C-" + row.id
            })),
            ...(withdrawalResult.data || []).map(row => ({
                id: row.id, type: "Withdrawal", amount: Number(row.amount || 0),
                date: row.created_at, displayDate: row.created_at,
                reference: "RIH-W-" + row.id, reason: row.reason || "Savings withdrawal"
            }))
        ].filter(row => {
            const date = new Date(row.date);
            return date instanceof Date && !Number.isNaN(date.getTime()) && date.getFullYear() === year && Number.isFinite(row.amount);
        }).sort((a, b) => new Date(a.date) - new Date(b.date));

        transactions.forEach(row => {
            const month = new Date(row.date).getMonth();
            if (row.type === "Contribution") monthRows[month].contributions += row.amount;
            else monthRows[month].withdrawals += row.amount;
        });
        const totalContributions = monthRows.reduce((sum, row) => sum + row.contributions, 0);
        const totalWithdrawals = monthRows.reduce((sum, row) => sum + row.withdrawals, 0);
        const money = amount => "KSh " + Number(amount || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
        const lines = [
            "RIHULA MUKHOBOLA - PERSONAL SAVINGS REPORT",
            "Report year: " + year,
            "Member: " + String(user.name || "RIHULA member"),
            "Phone: " + String(user.phone),
            "Generated: " + new Date().toLocaleString("en-GB"),
            "SUMMARY",
            "Total Contributions: " + money(totalContributions),
            "Total Withdrawals: " + money(totalWithdrawals),
            "Net Savings: " + money(totalContributions - totalWithdrawals),
            "MONTHLY BREAKDOWN"
        ];
        monthRows.forEach(row => {
            const monthName = new Date(year, row.month, 1).toLocaleDateString("en-GB", { month: "long" });
            lines.push(monthName + ": Contributed " + money(row.contributions) + " | Withdrawn " + money(row.withdrawals) + " | Net " + money(row.contributions - row.withdrawals));
        });
        lines.push("TRANSACTION HISTORY");
        if (!transactions.length) {
            lines.push("No transactions found for " + year + ".");
        } else {
            transactions.forEach(row => {
                const date = row.type === "Contribution"
                    ? formatContributionCollectionDate(row.displayDate)
                    : new Date(row.displayDate).toLocaleDateString("en-GB");
                const sign = row.type === "Contribution" ? "+" : "-";
                lines.push(`${date} | ${row.type} | ${sign}${money(row.amount)} | ${row.reference}`);
            });
        }
        lines.push("This report includes recorded transactions from 1 January to 31 December " + year + ".");
        lines.push("For official M-PESA confirmation, retain your Safaricom message/receipt.");
        lines.push("RIHULA MUKHOBOLA");

        const blob = createSimplePdf(lines, "RIHULA PERSONAL SAVINGS REPORT");
        saveStatementPdf(blob, "RIHULA_Savings_Report_" + year + ".pdf", pwaWindow);
        if (typeof showPopup === "function") showPopup("Your " + year + " savings report is ready to download.", "success");
    } catch (error) {
        if (pwaWindow && !pwaWindow.closed) pwaWindow.close();
        console.error("RIHULA annual savings report error:", error);
        if (typeof showPopup === "function") showPopup("Could not prepare your annual report. Please try again.", "error");
    }
}

// Keep the personal contribution summary current when a contribution is
// recorded from another screen/device. Realtime is used when enabled; the
// visibility/focus refresh and 30-second fallback cover missed events.
