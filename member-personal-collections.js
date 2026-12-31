let rihulaPersonalContributionChannel = null;
let rihulaPersonalContributionRefreshTimer = null;
let rihulaPersonalContributionRefreshBusy = false;

function setupPersonalContributionAutoRefresh() {
    if (rihulaPersonalContributionChannel || !window.db) return;

    try {
        rihulaPersonalContributionChannel = window.db
            .channel("rihula-personal-contribution-summary")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "contributions"
            }, () => {
                refreshPersonalContributionSummary();
                // Refresh anonymous Wednesday/Saturday totals from the RPC too.
                if (typeof loadGroupGoal === "function") loadGroupGoal();
            })
            .subscribe();
    } catch (error) {
        console.warn("RIHULA contribution realtime subscription unavailable:", error);
    }

    if (!rihulaPersonalContributionRefreshTimer) {
        rihulaPersonalContributionRefreshTimer = setInterval(() => {
            if (!document.hidden) {
                refreshPersonalContributionSummary();
                if (typeof loadGroupGoal === "function") loadGroupGoal();
            }
        }, 30000);
    }

    if (!window.__rihulaContributionFocusRefreshBound) {
        window.__rihulaContributionFocusRefreshBound = true;
        window.addEventListener("focus", () => {
            refreshPersonalContributionSummary();
            if (typeof loadGroupGoal === "function") loadGroupGoal();
        });
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) {
                refreshPersonalContributionSummary();
                if (typeof loadGroupGoal === "function") loadGroupGoal();
            }
        });
    }
}

async function refreshPersonalContributionSummary() {
    if (rihulaPersonalContributionRefreshBusy) return;
    rihulaPersonalContributionRefreshBusy = true;
    try {
        await loadCollectionPeriods();
        await loadPersonalCollectionSummary();
    } finally {
        rihulaPersonalContributionRefreshBusy = false;
    }
}

// Personal collection tracker. This query is restricted to the signed-in
// member's own phone number; group totals are never used in this card.
async function loadPersonalCollectionSummary() {
    const wednesdayEl = document.getElementById("personalWednesdayTotal");
    const saturdayEl = document.getElementById("personalSaturdayTotal");
    const allTimeEl = document.getElementById("personalAllTimeTotal");
    const updatedEl = document.getElementById("personalCollectionUpdated");
    if (!wednesdayEl || !saturdayEl || !allTimeEl) return;

    const money = value => "KSh " + Number(value || 0).toLocaleString("en-KE", {
        maximumFractionDigits: 2
    });

    try {
        const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
        if (!user || !user.phone) {
            wednesdayEl.textContent = "KSh 0";
            saturdayEl.textContent = "KSh 0";
            allTimeEl.textContent = "KSh 0";
            if (updatedEl) updatedEl.textContent = "Sign in to view your personal collection totals.";
            return;
        }

        const { data, error } = await db
            .from("contributions")
            .select("amount, created_at")
            .eq("member_phone", String(user.phone));

        if (error) throw error;

        // Use Kenya calendar dates, independent of the phone's device timezone.
        const kenyaDateKey = value => {
            const parts = new Intl.DateTimeFormat("en-GB", {
                timeZone: "Africa/Nairobi",
                year: "numeric", month: "2-digit", day: "2-digit"
            }).formatToParts(value);
            const get = type => parts.find(part => part.type === type)?.value || "00";
            return `${get("year")}-${get("month")}-${get("day")}`;
        };
        const dateFromKey = key => {
            const [year, month, day] = key.split("-").map(Number);
            return new Date(Date.UTC(year, month - 1, day, 12));
        };
        const keyFromDate = date => date.toISOString().slice(0, 10);
        const shiftDateKey = (key, days) => {
            const date = dateFromKey(key);
            date.setUTCDate(date.getUTCDate() + days);
            return keyFromDate(date);
        };
        const isoDay = key => {
            const day = dateFromKey(key).getUTCDay(); // Sunday=0
            return day === 0 ? 7 : day;
        };

        const todayKey = kenyaDateKey(new Date());
        const todayIsoDay = isoDay(todayKey);
        // The Wednesday collection closes on Wednesday; Sunday starts the next
        // Sunday–Wednesday period. The Saturday collection closes on Saturday.
        const currentWednesdayOffset = todayIsoDay === 7 ? 3 : 3 - todayIsoDay;
        const currentSaturdayOffset = todayIsoDay === 7 ? 6 : 6 - todayIsoDay;
        const currentWednesdayKey = shiftDateKey(todayKey, currentWednesdayOffset);
        const currentSaturdayKey = shiftDateKey(todayKey, currentSaturdayOffset);

        let wednesdayTotal = 0;
        let saturdayTotal = 0;
        let allTimeTotal = 0;

        (data || []).forEach(row => {
            const amount = Number(row.amount || 0);
            if (!Number.isFinite(amount) || amount <= 0 || !row.created_at) return;
            const contributionKey = kenyaDateKey(new Date(row.created_at));
            const day = isoDay(contributionKey);
            allTimeTotal += amount;

            // Sunday–Wednesday belong to Wednesday; Thursday–Saturday belong to Saturday.
            const collectionKey = day === 7 || day <= 3
                ? shiftDateKey(contributionKey, day === 7 ? 3 : 3 - day)
                : shiftDateKey(contributionKey, 6 - day);

            if (collectionKey === currentWednesdayKey) wednesdayTotal += amount;
            if (collectionKey === currentSaturdayKey) saturdayTotal += amount;
        });

        wednesdayEl.textContent = money(wednesdayTotal);
        saturdayEl.textContent = money(saturdayTotal);
        allTimeEl.textContent = money(allTimeTotal);
        if (updatedEl) {
            updatedEl.textContent = "Updated " + new Intl.DateTimeFormat("en-KE", {
                timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit"
            }).format(new Date()) + " · Kenya time";
        }
    } catch (error) {
        console.error("RIHULA personal collection totals failed:", error);
        if (updatedEl) updatedEl.textContent = "Could not refresh totals. Check your connection and try again.";
    }
}

window.loadPersonalCollectionSummary = loadPersonalCollectionSummary;

async function loadCollectionPeriods() {
    try {
        const user = JSON.parse(
            localStorage.getItem("loggedUser") || "null"
        );

        const todayEl =
            document.getElementById("memberCollectedToday");

        const weekEl =
            document.getElementById("memberCollectedWeek");

        const monthEl =
            document.getElementById("memberCollectedMonth");

        // This card is PERSONAL only.
        // Never use group totals here.
        if (!user || !user.phone) {
            if (todayEl) todayEl.textContent = "KSh 0";
            if (weekEl) weekEl.textContent = "KSh 0";
            if (monthEl) monthEl.textContent = "KSh 0";
            return;
        }

        const normalizePhone = phone => {
            let p = String(phone || "").replace(/\D/g, "");

            if (p.startsWith("254")) {
                p = "0" + p.substring(3);
            }

            return p;
        };

        const myPhone = normalizePhone(user.phone);

        // Load contribution rows and keep ONLY this member's rows.
        const { data, error } = await db
            .from("contributions")
            .select("member_phone, amount, created_at")
            .eq("member_phone", String(user.phone));

        if (error) {
            console.error(
                "Personal contribution periods error:",
                error
            );

            if (todayEl) todayEl.textContent = "KSh 0";
            if (weekEl) weekEl.textContent = "KSh 0";
            if (monthEl) monthEl.textContent = "KSh 0";
            return;
        }

        const mine = data || [];

        const now = new Date();

        const startOfDay = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        const startOfWeek = new Date(startOfDay);
        const daysFromMonday =
            (startOfDay.getDay() + 6) % 7;

        startOfWeek.setDate(
            startOfWeek.getDate() - daysFromMonday
        );

        const startOfMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        let today = 0;
        let week = 0;
        let month = 0;

        mine.forEach(row => {
            const date = new Date(row.created_at);
            const amount = Number(row.amount || 0);

            if (Number.isNaN(date.getTime())) return;

            if (date >= startOfDay) today += amount;
            if (date >= startOfWeek) week += amount;
            if (date >= startOfMonth) month += amount;
        });

        const format = value =>
            "KSh " + Number(value || 0).toLocaleString("en-KE");

        if (todayEl) todayEl.textContent = format(today);
        if (weekEl) weekEl.textContent = format(week);
        if (monthEl) monthEl.textContent = format(month);

        console.log("RIHULA PERSONAL CONTRIBUTIONS", {
            memberPhone: user.phone,
            today,
            week,
            month,
            records: mine.length
        });

    } catch (error) {
        console.error(
            "Personal contribution periods failed:",
            error
        );
    }
}

