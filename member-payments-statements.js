async function requestRihulaMpesaPayment() {
    const button = document.getElementById("mpesaPayButton");
    const phoneInput = document.getElementById("mpesaPhone");
    const amountInput = document.getElementById("mpesaAmount");
    const statusEl = document.getElementById("mpesaPaymentStatus");

    const setStatus = (message, state = "waiting") => {
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.style.color = state === "error" ? "#b42318" :
            state === "success" ? "#087f3e" : "#176b4d";
    };

    if (!button || !phoneInput || !amountInput || !statusEl) {
        console.error("RIHULA M-PESA: payment form elements are missing.");
        if (typeof showPopup === "function") showPopup("The M-PESA form is not ready. Refresh and try again.", "error");
        return;
    }
    if (button.disabled) return;

    const phone = String(phoneInput.value || "").trim();
    const amount = Number(amountInput.value);
    const digits = phone.replace(/\D/g, "");
    const normalizedPhone = digits.startsWith("0") && digits.length === 10
        ? "254" + digits.slice(1)
        : (digits.startsWith("254") ? digits : ((digits.length === 9 && /^[17]/.test(digits)) ? "254" + digits : digits));

    if (!/^254[17]\d{8}$/.test(normalizedPhone)) {
        setStatus("Enter a valid Kenyan Safaricom number, e.g. 0712345678.", "error");
        phoneInput.focus();
        return;
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > 250000) {
        setStatus("Enter a contribution amount from KSh 1 to KSh 250,000.", "error");
        amountInput.focus();
        return;
    }

    button.disabled = true;
    const originalButtonText = button.textContent;
    button.textContent = "Sending request...";
    let requestStarted = false;

    try {
        if (typeof window.waitForRihulaDb === "function") await window.waitForRihulaDb();
        if (!window.db || !window.db.auth || !window.db.functions) {
            throw new Error("RIHULA connection is not ready. Refresh the page and try again.");
        }

        const { data: sessionData, error: sessionError } = await window.db.auth.getSession();
        const session = sessionData && sessionData.session;
        if (sessionError || !session || !session.access_token) {
            throw new Error("Please sign in again before making a payment.");
        }

        setStatus("Contacting Safaricom securely. Please wait...");
        const { data, error } = await window.db.functions.invoke("rehula-mpesa", {
            body: { phone: normalizedPhone, amount: amount }
        });

        if (error) {
            let detail = error.message || "The payment request could not be sent.";
            if (error.context && typeof error.context.json === "function") {
                try {
                    const payload = await error.context.json();
                    if (payload && payload.error) detail = payload.error;
                } catch (_) {}
            }
            throw new Error(detail);
        }
        if (!data || data.success !== true) {
            throw new Error((data && data.error) || "Safaricom did not confirm that the STK request started.");
        }

        requestStarted = true;
        setStatus("M-PESA prompt requested. Check your phone and enter your PIN if you want to complete payment. Waiting for Safaricom confirmation...");
        if (typeof showPopup === "function") showPopup("M-PESA prompt sent. Complete the payment on your phone.", "success");

        // Support common response key styles without assuming one exact casing.
        const checkoutId = data.checkoutRequestId || data.checkout_request_id ||
            data.CheckoutRequestID || data.checkoutRequestID || null;

        if (!checkoutId) {
            setStatus("M-PESA prompt sent. Complete payment on your phone. This page could not start automatic status checking, so refresh your contribution history after Safaricom confirms.");
            return;
        }

        // Poll the secured status function as well as the transaction row.
        // The function retries Safaricom STK verification when the callback was
        // received but Safaricom's query service was temporarily unavailable.
        const maxChecks = 30; // about 90 seconds
        for (let attempt = 0; attempt < maxChecks; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 3000));
            setStatus("Waiting for Safaricom to confirm your payment... Please keep this page open.");
            try {
                // Retry the server-side verification every 12 seconds, not on every poll.
                if (attempt % 4 === 0 && window.db && window.db.functions) {
                    const { data: verification, error: verificationError } = await window.db.functions.invoke(
                        "rehula-mpesa-status",
                        { body: { checkoutRequestId: checkoutId } }
                    );
                    if (verificationError) {
                        console.warn("RIHULA Safaricom verification retry is pending:", verificationError.message);
                    } else if (verification && verification.status === "success") {
                        console.log("RIHULA M-PESA payment verified by retry endpoint.");
                    }
                }

                const { data: tx, error: readError } = await window.db
                    .from("mpesa_transactions")
                    .select("status, mpesa_receipt, result_description")
                    .eq("checkout_request_id", checkoutId)
                    .maybeSingle();

                if (readError) {
                    console.warn("RIHULA M-PESA status check is not available to this member session:", readError.message);
                    break;
                }
                if (!tx) continue;
                const status = String(tx.status || "").toLowerCase();
                if (status === "success" || status === "successful" || status === "completed") {
                    const receipt = tx.mpesa_receipt ? " Receipt: " + tx.mpesa_receipt + "." : "";
                    const loggedMember = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
                    const officialReference = tx.mpesa_receipt || checkoutId;
                    window.__rihulaLastConfirmedMpesaReceipt = {
                        memberName: loggedMember.name || "Member",
                        memberPhone: normalizedPhone,
                        reference: "MPESA-" + officialReference,
                        type: "contribution",
                        amount: amount,
                        date: new Date().toISOString(),
                        description: "Confirmed M-PESA contribution",
                        status: "Confirmed by Safaricom callback"
                    };
                    const receiptPanel = document.getElementById("mpesaReceiptPanel");
                    const receiptReference = document.getElementById("mpesaReceiptReference");
                    if (receiptPanel) receiptPanel.hidden = false;
                    if (receiptReference) receiptReference.textContent = "Reference: " + officialReference;
                    setStatus("Payment received successfully!" + receipt + " Updating your RIHULA balances and goals...", "success");
                    if (typeof showPopup === "function") showPopup("M-PESA payment confirmed." + receipt, "success");

                    // Refresh all existing member-side finance views after the server
                    // has marked this transaction successful. This is UI-only and
                    // does not write or duplicate any contribution records.
                    try {
                        const loggedUser = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
                        const memberPhone = String(loggedUser.phone || "").trim();
                        const refreshTasks = [];
                        if (memberPhone && typeof window.loadContributionHistory === "function") {
                            refreshTasks.push(window.loadContributionHistory(memberPhone));
                        } else if (memberPhone) {
                            // loadContributionHistory is a classic-script function in this page.
                            try { refreshTasks.push(loadContributionHistory(memberPhone)); } catch (_) {}
                        }
                        if (typeof window.refreshRihulaFinance === "function") refreshTasks.push(window.refreshRihulaFinance());
                        if (typeof window.loadCollectionPeriods === "function") refreshTasks.push(window.loadCollectionPeriods());
                        else { try { refreshTasks.push(loadCollectionPeriods()); } catch (_) {} }
                        if (memberPhone && typeof window.loadSavingsStats === "function") refreshTasks.push(window.loadSavingsStats(memberPhone));
                        if (memberPhone && typeof window.loadSavingsIntelligence === "function") refreshTasks.push(window.loadSavingsIntelligence(memberPhone));
                        if (typeof window.loadGroupGoal === "function") refreshTasks.push(window.loadGroupGoal());
                        if (typeof window.loadContributionDayTotals === "function") refreshTasks.push(window.loadContributionDayTotals());
                        await Promise.allSettled(refreshTasks);
                        setStatus("Payment received successfully!" + receipt + " Your RIHULA balances and goals have been refreshed.", "success");
                    } catch (refreshError) {
                        console.warn("RIHULA payment succeeded but dashboard refresh needs retry:", refreshError);
                        setStatus("Payment received successfully!" + receipt + " Refresh the dashboard if your balances have not updated yet.", "success");
                    }
                    return;
                }
                if (["failed", "cancelled", "canceled", "rejected"].includes(status)) {
                    setStatus((tx.result_description || (status === "cancelled" || status === "canceled" ? "Payment was cancelled." : "Payment was not completed.")) + " You can try again if no money was deducted.", "error");
                    return;
                }
            } catch (pollError) {
                console.warn("RIHULA M-PESA status polling error:", pollError);
                break;
            }
        }

        setStatus("Your STK prompt was sent. Payment is still awaiting confirmation, or automatic status access is unavailable. Do not pay again yet; check your M-PESA message and RIHULA contribution history shortly.");
    } catch (error) {
        console.error("RIHULA M-PESA request failed:", error);
        const message = error && error.message ? error.message : "Unable to start M-PESA payment. Please try again.";
        setStatus(message, "error");
        if (typeof showPopup === "function") showPopup(message, "error");
    } finally {
        button.disabled = false;
        button.textContent = originalButtonText || "Pay with M-Pesa";
    }
}

function copyMpesaNumber() {
    // Manual payment details: RIHULA Buy Goods Till shown on the M-Pesa poster.
    const number = "4537422";

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(number)
            .then(() => showPopup("M-Pesa Till number copied.", "success"))
            .catch(() => showPopup("Could not copy the Till number.", "error"));
        return;
    }

    const temp = document.createElement("textarea");
    temp.value = number;
    document.body.appendChild(temp);
    temp.select();

    try {
        document.execCommand("copy");
        showPopup("M-Pesa Till number copied.", "success");
    } catch (error) {
        showPopup("Could not copy the Till number.", "error");
    }

    temp.remove();
}
function getMostRecentWeekdayDate(value, targetDay) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    const diff = (date.getDay() - targetDay + 7) % 7;
    date.setDate(date.getDate() - diff);
    date.setHours(0, 0, 0, 0);
    return date;
}

async function loadContributionDayTotals() {
    try {
        // Prefer the same authoritative server-side summary used by Group Goal.
        let summary = window.rihulaGroupGoalSummary;
        if (!summary) {
            await window.waitForRihulaDb();
            const { data, error } = await db.rpc("get_group_goal_summary");
            if (error) throw error;
            summary = data || {};
            window.rihulaGroupGoalSummary = summary;
        }

        renderContributionDaySummary(summary);
    } catch (error) {
        console.error("Contribution day error:", error);
        const wednesdayEl = document.getElementById("wednesdayAmount");
        const saturdayEl = document.getElementById("saturdayAmount");
        if (wednesdayEl) wednesdayEl.innerText = "Unable to load";
        if (saturdayEl) saturdayEl.innerText = "Unable to load";
    }
}

/* Android/browser Back is handled by openMemberScreen/popstate above. */

function createSimplePdf(lines, title) {
    // Branded, vector-based RIHULA statement PDF. Keeps the existing
    // Supabase data flow and the existing createSimplePdf(lines, title) API.
    const W = 595, H = 842, L = 42, R = 553;
    const pages = [];
    let cmds = [];
    let y = 0;

    const rgb = (r, g, b) => `${r} ${g} ${b}`;
    const green = rgb(0.055, 0.36, 0.22);
    const dark = rgb(0.12, 0.16, 0.14);
    const muted = rgb(0.39, 0.44, 0.41);
    const pale = rgb(0.91, 0.96, 0.92);
    const lineColor = rgb(0.84, 0.89, 0.85);

    const clean = value => String(value ?? "")
        .replace(/[^\x20-\x7E]/g, "?")
        .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

    function text(x, yy, value, size = 9, color = dark, font = "F1") {
        cmds.push(`BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x} ${yy} Tm (${clean(value)}) Tj ET`);
    }
    function rect(x, yy, w, h, color) {
        cmds.push(`${color} rg ${x} ${yy} ${w} ${h} re f`);
    }
    function rule(x1, yy, x2, color = lineColor) {
        cmds.push(`${color} RG 0.6 w ${x1} ${yy} m ${x2} ${yy} l S`);
    }
    function newPage() {
        if (cmds.length) pages.push(cmds.join("\n"));
        cmds = [];
        y = 0;
        // Header panel
        rect(0, 690, W, 152, green);
        text(L, 794, "RIHULA MUKHOBOLA", 19, "1 1 1", "F2");
        text(L, 776, "YOUTH ASSOCIATION", 8, "0.85 0.95 0.88", "F1");
        rule(L, 760, R, "0.65 0.82 0.70");
        text(L, 731, isAnnualReport ? "ANNUAL SAVINGS REPORT" : "MEMBER SAVINGS STATEMENT", 15, "1 1 1", "F2");
        text(L, 712, "OFFICIAL MEMBER FINANCIAL RECORD", 8, "0.85 0.95 0.88");
        y = 660;
    }
    function section(label) {
        if (y < 100) newPage();
        rect(L, y - 5, R - L, 20, pale);
        text(L + 9, y + 2, label.toUpperCase(), 8, green, "F2");
        y -= 28;
    }
    function paragraph(label, value) {
        text(L, y, label, 8, muted);
        text(145, y, value, 9, dark, "F2");
        y -= 17;
    }

    const raw = (lines || []).map(v => String(v));
    const member = (raw.find(v => v.startsWith("Member:")) || "Member: Member").replace(/^Member:\s*/, "");
    const phone = (raw.find(v => v.startsWith("Phone:")) || "Phone: Not available").replace(/^Phone:\s*/, "");
    const generated = (raw.find(v => v.startsWith("Generated:")) || "Generated:").replace(/^Generated:\s*/, "");
    const txStart = raw.findIndex(v => v.trim() === "TRANSACTION HISTORY");
    const summaryStart = raw.findIndex(v => v.trim() === "SUMMARY");
    const monthlyStart = raw.findIndex(v => v.trim() === "MONTHLY BREAKDOWN");
    const txEnd = [summaryStart, monthlyStart].filter(v => v >= 0 && v > txStart);
    const txLines = txStart >= 0 ? raw.slice(txStart + 1, txEnd.length ? Math.min(...txEnd) : raw.length).filter(v => v.includes(" | ")) : [];
    const summaryEnd = [monthlyStart, txStart].filter(v => v >= 0 && v > summaryStart);
    const summaryLines = summaryStart >= 0 ? raw.slice(summaryStart + 1, summaryEnd.length ? Math.min(...summaryEnd) : raw.length).filter(Boolean) : [];
    const monthlyEnd = txStart >= 0 && txStart > monthlyStart ? txStart : raw.length;
    const monthlyLines = monthlyStart >= 0 ? raw.slice(monthlyStart + 1, monthlyEnd).filter(Boolean) : [];
    const isAnnualReport = raw.some(v => /PERSONAL SAVINGS REPORT|ANNUAL SAVINGS REPORT/i.test(v));

    newPage();
    section("Member information");
    paragraph("Member name", member);
    paragraph("Registered phone", phone);
    paragraph("Statement generated", generated);
    y -= 8;

    // Summary figures are parsed from the same values already calculated by
    // the existing statement handler; no financial values are recomputed here.
    section("Savings summary");
    const summary = summaryLines.map(v => {
        const p = v.indexOf(":");
        return p >= 0 ? [v.slice(0, p).trim(), v.slice(p + 1).trim()] : [v, ""];
    });
    const cards = summary.slice(0, 3);
    const cardW = (R - L - 16) / 3;
    cards.forEach((item, i) => {
        const x = L + i * (cardW + 8);
        rect(x, y - 42, cardW, 48, i === 2 ? pale : "0.96 0.97 0.96");
        text(x + 8, y - 10, item[0].replace("Total ", "").toUpperCase(), 6.5, muted, "F2");
        text(x + 8, y - 29, item[1], 10, i === 2 ? green : dark, "F2");
    });
    y -= 66;

    if (monthlyLines.length) {
        section("Monthly breakdown");
        monthlyLines.forEach((entry, index) => {
            if (y < 75) newPage();
            if (index % 2 === 0) rect(L, y - 8, R - L, 19, "0.97 0.98 0.97");
            text(L + 8, y, entry, 7.5, dark);
            y -= 20;
        });
        y -= 5;
    }

    section("Transaction history");
    // Table heading
    rect(L, y - 4, R - L, 20, green);
    text(L + 8, y + 2, "DATE", 7, "1 1 1", "F2");
    text(155, y + 2, "TYPE / REFERENCE", 7, "1 1 1", "F2");
    text(490, y + 2, "AMOUNT", 7, "1 1 1", "F2");
    y -= 25;

    if (!txLines.length) {
        text(L + 8, y, "No transactions found for this statement period.", 9, muted);
        y -= 20;
    } else {
        txLines.forEach((entry, index) => {
            if (y < 75) {
                newPage();
                section("Transaction history (continued)");
                rect(L, y - 4, R - L, 20, green);
                text(L + 8, y + 2, "DATE", 7, "1 1 1", "F2");
                text(155, y + 2, "TYPE / REFERENCE", 7, "1 1 1", "F2");
                text(490, y + 2, "AMOUNT", 7, "1 1 1", "F2");
                y -= 25;
            }
            const parts = entry.split(" | ");
            const date = parts[0] || "";
            const type = parts[1] || "";
            const amount = parts[2] || "";
            const reference = parts.slice(3).join(" | ");
            if (index % 2 === 0) rect(L, y - 8, R - L, 22, "0.97 0.98 0.97");
            text(L + 8, y, date, 7.5, dark);
            text(155, y, type, 8, type === "Contribution" ? green : dark, "F2");
            text(155, y - 10, reference, 6.5, muted);
            text(490, y, amount, 7.5, type === "Contribution" ? green : dark, "F2");
            y -= 25;
        });
    }

    // Footer on each generated page.
    const footer = () => {
        rule(L, 42, R);
        text(L, 27, "RIHULA MUKHOBOLA ASSOCIATION", 7, green, "F2");
        text(365, 27, "Computer-generated statement", 7, muted);
    };
    footer();
    pages.push(cmds.join("\n"));

    const objects = [];
    const add = body => { objects.push(body); return objects.length; };
    const catalogId = add("");
    const pagesId = add("");
    const regularId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    const boldId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    const pageIds = [];

    pages.forEach(stream => {
        const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
        const pageId = add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${regularId} 0 R /F2 ${boldId} 0 R >> >> /Contents ${contentId} 0 R >>`);
        pageIds.push(pageId);
    });
    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    let pdf = "%PDF-1.4\n%RIHULA\n";
    const offsets = [0];
    objects.forEach((obj, i) => {
        offsets.push(pdf.length);
        pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([pdf], { type: "application/pdf" });
}

function saveStatementPdf(blob, fileName, pwaWindow) {
    // Always request a file download, including when RIHULA is installed as a
    // PWA. Navigating a PWA window to a blob URL opens the PDF viewer instead
    // of saving the statement to the device.
    if (pwaWindow && !pwaWindow.closed) {
        pwaWindow.close();
    }

    const pdfUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = fileName;
    link.setAttribute("download", fileName);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Keep the object URL alive long enough for Android Chrome to begin saving.
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 120000);
}

async function downloadStatement() {
    const button = document.querySelector('[onclick="downloadStatement()"]');
    const isPwa = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    let pwaWindow = null;

    // Open a blank tab immediately while the click is still user-initiated.
    // After the async Supabase reads finish, the generated PDF is loaded into it.
    if (isPwa) {
        pwaWindow = window.open("about:blank", "_blank");
    }

    try {
        const user = JSON.parse(localStorage.getItem("loggedUser"));
        if (!user || !user.phone) {
            showPopup("Unable to identify member", "error");
            return;
        }

        if (button) {
            button.disabled = true;
            button.innerText = "⏳ Preparing...";
        }

        const { data: contributions, error: contributionError } = await db
            .from("contributions")
            .select("id, amount, created_at")
            .eq("member_phone", String(user.phone))
            .order("created_at", { ascending: true });

        if (contributionError) throw contributionError;

        const { data: withdrawals, error: withdrawalError } = await db
            .from("withdrawals")
            .select("id, amount, reason, created_at")
            .eq("member_phone", String(user.phone))
            .order("created_at", { ascending: true });

        if (withdrawalError) throw withdrawalError;

        // Keep each database record individually traceable in the statement.
        // Contributions still display their official collection day.
        const transactions = [
            ...(contributions || []).map(item => ({
                type: "Contribution",
                amount: Number(item.amount || 0),
                date: getContributionCollectionDate(item.created_at) || item.created_at,
                reference: "RIH-C-" + item.id
            })),
            ...(withdrawals || []).map(item => ({
                type: "Withdrawal",
                amount: Number(item.amount || 0),
                date: item.created_at,
                reference: "RIH-W-" + item.id,
                reason: item.reason || "Savings withdrawal"
            }))
        ].sort((a, b) => new Date(a.date) - new Date(b.date));

        let totalContributions = 0;
        let totalWithdrawals = 0;
        transactions.forEach(item => {
            if (item.type === "Contribution") totalContributions += item.amount;
            else totalWithdrawals += item.amount;
        });

        const balance = totalContributions - totalWithdrawals;

        const lines = [
            "RIHULA MUKHOBOLA ASSOCIATION",
            "MEMBER SAVINGS STATEMENT",
            "",
            `Member: ${user.name || "Member"}`,
            `Phone: ${user.phone}`,
            `Generated: ${new Date().toLocaleDateString("en-GB")}`,
            "",
            "TRANSACTION HISTORY",
            ""
        ];

        if (!transactions.length) {
            lines.push("No transactions found.");
        } else {
            transactions.forEach(item => {
                const date = item.type === "Contribution"
                    ? formatContributionCollectionDate(item.date)
                    : new Date(item.date).toLocaleDateString("en-GB");
                const sign = item.type === "Contribution" ? "+" : "-";
                lines.push(`${date} | ${item.type} | ${sign}KSh ${item.amount.toLocaleString()} | ${item.reference}`);
            });
        }

        lines.push(
            "",
            "SUMMARY",
            `Total Contributions: KSh ${totalContributions.toLocaleString()}`,
            `Total Withdrawals: KSh ${totalWithdrawals.toLocaleString()}`,
            `NET SAVINGS: KSh ${balance.toLocaleString()}`
        );

        const safeName = (user.name || "member")
            .replace(/[^a-z0-9]/gi, "_")
            .replace(/_+/g, "_")
            .replace(/^_|_$/g, "")
            .toLowerCase();
        const fileName = `RIHULA_Statement_${safeName || "member"}.pdf`;

        const pdfBlob = createSimplePdf(lines, "MEMBER SAVINGS STATEMENT");
        saveStatementPdf(pdfBlob, fileName, pwaWindow);

        showPopup("✅ Statement download started. Check your phone's Downloads folder.", "success");

    } catch (error) {
        console.error("Statement download error:", error);
        showPopup("❌ Unable to create statement. Please try again.", "error");
    } finally {
        if (button) {
            button.disabled = false;
            button.innerText = "📥 Download Statement";
        }
    }
}



// Expose summary refresh for other RIHULA screens.
window.loadCollectionPeriods = loadCollectionPeriods;
window.refreshPersonalContributionSummary = refreshPersonalContributionSummary;
