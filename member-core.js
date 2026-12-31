/* =========================================================
   RIHULA GLOBAL LANGUAGE SYSTEM — English / Kiswahili
   This translates the member interface, not just the Profile screen.
   It is client-side only; no Supabase/database changes are needed.
   ========================================================= */
(function () {
    const STORAGE_KEY = "rihulaLanguage";
    const translations = {
        "en": {},
        "sw": {
            "Members Dashboard":"Dashibodi ya Wanachama",
            "Member account":"Akaunti ya mwanachama",
            "Logout":"Ondoka",
            "Today":"Leo",
            "This week":"Wiki hii",
            "This month":"Mwezi huu",
            "My contributions":"Michango yangu",
            "View Group Insights":"Angalia Taarifa za Kikundi",
            "RIHULA Savings":"Akiba ya RIHULA",
            "Group Goal":"Lengo la Kikundi",
            "Do more with your RIHULA account":"Fanya zaidi kupitia akaunti yako ya RIHULA",
            "Manage savings, members and association activities.":"Dhibiti akiba, wanachama na shughuli za chama.",
            "Contribute":"Changia",
            "My Savings history":"Historia ya Akiba Yangu",
            "Members":"Wanachama",
            "Leadership":"Uongozi",
            "Community Chat":"Mazungumzo ya Jumuiya",
            "My Account":"Akaunti Yangu",
            "YOUR RIHULA SPACE":"NAFASI YAKO YA RIHULA",
            "Save. Grow. Belong.":"Okoa. Kua. Shiriki.",
            "Everything you need for your membership, savings and community life in one place.":"Kila unachohitaji kuhusu uanachama, akiba na maisha ya jumuiya katika sehemu moja.",
            "Quick tools":"Zana za Haraka",
            "Useful actions without leaving your dashboard.":"Vitendo muhimu bila kuondoka kwenye dashibodi yako.",
            "Statement":"Taarifa ya Akiba",
            "View my history":"Angalia historia yangu",
            "Track progress":"Fuatilia maendeleo",
            "Badges":"Beji",
            "See achievements":"Angalia mafanikio",
            "Updates":"Taarifa Mpya",
            "Latest news":"Habari za hivi karibuni",
            "My savings":"Akiba yangu",
            "Active member":"Mwanachama hai",
            "My goal":"Lengo langu",
            "RIHULA Updates 🔥":"Taarifa za RIHULA 🔥",
            "View all":"Angalia zote",
            "Welcome to RIHULA Mukhobola":"Karibu RIHULA Mukhobola",
            "Stay updated with contributions, meetings and association news.":"Endelea kupata taarifa kuhusu michango, mikutano na habari za chama.",
            "My Achievements":"Mafanikio Yangu",
            "Loading achievements...":"Inapakia mafanikio...",
            "Keep saving to unlock achievements.":"Endelea kuweka akiba ili kufungua mafanikio.",
            "Back":"Rudi",
            "My Contribution History":"Historia ya Michango Yangu",
            "My Profile":"Wasifu Wangu",
            "Upload Profile Photo":"Pakia Picha ya Wasifu",
            "Tap to choose a photo. It uploads automatically.":"Gusa kuchagua picha. Itapakiwa kiotomatiki.",
            "My Savings Goal":"Lengo Langu la Akiba",
            "Enter Goal Amount":"Weka Kiasi cha Lengo",
            "Save Goal":"Hifadhi Lengo",
            "Leadership Team":"Timu ya Uongozi",
            "Chairman":"Mwenyekiti",
            "Secretary":"Katibu",
            "Treasurer":"Mweka Hazina",
            "Organiser":"Mratibu",
            "Association Members":"Wanachama wa Chama",
            "Search member...":"Tafuta mwanachama...",
            "Contribution Days":"Siku za Michango",
            "Make Contribution":"Fanya Mchango",
            "Payment Instructions":"Maelekezo ya Malipo",
            "Community Chat":"Mazungumzo ya Jumuiya",
            "AI Assistant":"Msaidizi wa AI",
            "Ask me anything...":"Niulize chochote...",
            "Send":"Tuma",
            "Home":"Nyumbani",
            "Savings":"Akiba",
            "Chat":"Mazungumzo",
            "Profile":"Wasifu",
            "Delete Message":"Futa Ujumbe",
            "Copy Message":"Nakili Ujumbe",
            "Cancel":"Ghairi",
            "Close":"Funga",
            "No transactions found.":"Hakuna miamala iliyopatikana.",
            "No members found.":"Hakuna wanachama waliopatikana.",
            "Loading...":"Inapakia...",
            "Language":"Lugha",
            "Choose your preferred language":"Chagua lugha unayopendelea",
            "Your language preference is saved automatically.":"Chaguo lako la lugha linahifadhiwa kiotomatiki.",
            "English":"Kiingereza",
            "Kiswahili":"Kiswahili",
            "Welcome back!":"Karibu tena!",
            "Good Morning":"Habari za Asubuhi",
            "Good Afternoon":"Habari za Mchana",
            "Good Evening":"Habari za Jioni",
            "Good Night":"Usiku Mwema"
        }
    };

    // Text nodes do not have .dataset. Keep original text safely in a WeakMap.
    // This prevents the language observer from throwing when it encounters
    // normal text nodes inside the page.
    const originalTextNodes = new WeakMap();

    function canonicalText(node) {
        if (!node || node.nodeType !== Node.TEXT_NODE) return "";

        if (!originalTextNodes.has(node)) {
            originalTextNodes.set(node, node.nodeValue || "");
        }

        return String(originalTextNodes.get(node) || "").trim();
    }

    function translateTextNode(node, lang) {
        const original = canonicalText(node);
        if (!original) return;
        const translated = (translations[lang] && translations[lang][original]) || original;
        if (node.nodeValue.trim() === original) {
            node.nodeValue = node.nodeValue.replace(original, translated);
        } else if (node.nodeValue.trim() === (translations.sw[original] || "__none__")) {
            node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), translated);
        }
    }

    function translateRoot(root, lang) {
        if (!root) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) {
            const n = walker.currentNode;
            if (n.parentElement && !["SCRIPT","STYLE","NOSCRIPT","OPTION"].includes(n.parentElement.tagName)) nodes.push(n);
        }
        nodes.forEach(n => translateTextNode(n, lang));

        root.querySelectorAll && root.querySelectorAll("input[placeholder], textarea[placeholder], [aria-label]").forEach(el => {
            ["placeholder","aria-label"].forEach(attr => {
                if (!el.hasAttribute(attr)) return;
                const original = el.dataset["rihulaOriginal"+attr.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())] || el.getAttribute(attr);
                const key = attr === "placeholder" ? "rihulaOriginalPlaceholder" : "rihulaOriginalAriaLabel";
                if (!el.dataset[key]) el.dataset[key] = original;
                const base = el.dataset[key];
                el.setAttribute(attr, (translations[lang] && translations[lang][base]) || base);
            });
        });
    }

    function apply(lang) {
        lang = lang === "sw" ? "sw" : "en";
        localStorage.setItem(STORAGE_KEY, lang);
        document.documentElement.lang = lang === "sw" ? "sw" : "en";
        translateRoot(document.body, lang);
        const select = document.getElementById("rihulaLanguageSelect");
        if (select) select.value = lang;
        const options = document.querySelectorAll("#rihulaLanguageSelect option");
        options.forEach(option => {
            if (option.value === "en") option.textContent = "🇬🇧 " + (lang === "sw" ? "Kiingereza" : "English");
            if (option.value === "sw") option.textContent = "🇰🇪 Kiswahili";
        });
        window.dispatchEvent(new CustomEvent("rihulaLanguageChanged", { detail: { language: lang } }));
    }

    function init() {
        const select = document.getElementById("rihulaLanguageSelect");
        if (select && !select.dataset.bound) {
            select.dataset.bound = "1";
            select.addEventListener("change", () => apply(select.value));
        }
        apply(localStorage.getItem(STORAGE_KEY) || "en");
        const observer = new MutationObserver(mutations => {
            const lang = localStorage.getItem(STORAGE_KEY) || "en";
            mutations.forEach(m => m.addedNodes.forEach(n => {
                if (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) translateRoot(n.nodeType === Node.TEXT_NODE ? n.parentElement : n, lang);
            }));
        });
        if (document.body) observer.observe(document.body, { childList:true, subtree:true });
    }

    window.RihulaLanguage = { apply, get: () => localStorage.getItem(STORAGE_KEY) || "en" };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
    else init();
})();

async function loadMemberData() {
    try {
        await window.waitForRihulaDb();
    } catch (error) {
        console.warn("RIHULA: Database not ready yet.", error.message);
        return;
    }


    const { data: authData, error: authError } = await db.auth.getUser();
    if (authError || !authData || !authData.user) {
        localStorage.removeItem("loggedUser");
        window.location.replace("login.html");
        return;
    }

    let user = null;
    const { data, error } = await db
        .from("members")
        .select("id,name,phone,email,auth_id,auth_user_id,role,status,photo_url,online,last_seen,goal,created_at,updated_at,is_admin,is_member,password_set,phone_normalized")
        .eq("auth_id", authData.user.id)
        .single();

    if (error || !data || data.is_member !== true) {
        localStorage.removeItem("loggedUser");
        try { await window.RihulaPush?.logout?.(); } catch (_) {}
        await db.auth.signOut();
        window.location.replace("login.html");
        return;
    }

    if (!error && data) {

        user = data;

        
        localStorage.setItem(
            "loggedUser",
            JSON.stringify(user)
        );
        updateOnlineStatus(true);
    }

    const hour = new Date().getHours();

let greeting = "";

if (hour >= 5 && hour < 12) {
    greeting = "🌅 Good Morning";
} else if (hour >= 12 && hour < 17) {
    greeting = "☀️ Good Afternoon";
} else if (hour >= 17 && hour < 21) {
    greeting = "🌇 Good Evening";
} else {
    greeting = "🌙 Good Night";
}

const firstName = user.name.split(" ")[0];

document.getElementById("welcomeName").innerHTML = `
<div style="line-height:1.4;">
    <div style="font-size:30px;font-weight:bold;">
        ${greeting}, ${firstName} 👋
    </div>
    <div style="font-size:16px;opacity:0.9;">
        Welcome back!
    </div>
</div>
`;
    const images =
        document.querySelectorAll("#profileImage");

    images.forEach(img => {
        if (user.photo_url) {
            img.src = user.photo_url;
        }
    });

    if (
        document.getElementById("profileScreenImage") &&
        user.photo_url
    ) {
        document.getElementById("profileScreenImage").src =
            user.photo_url;
    }

    await loadContributionHistory(user.phone);
    await loadSavingsStats(user.phone);
    await loadSavingsIntelligence(user.phone);
    await loadCollectionPeriods();
    setupPersonalContributionAutoRefresh();
    if (typeof window.loadMyRank === "function") await window.loadMyRank();
   await loadGroupGoal(); 
   await loadContributionDayTotals();
}

async function logout() {

    const user =
        JSON.parse(localStorage.getItem("loggedUser"));

    if (user) {

        const { error } = await db
            .from("members")
            .update({
                online: false,
                last_seen: new Date().toISOString()
            })
            .eq("phone", user.phone);

        if (error) console.warn("Could not update member online status during sign-out:", error.message);
    }

    try { await window.RihulaPush?.logout?.(); } catch (e) { console.warn("Webpushr sign-out cleanup failed", e); }
    try { await db.auth.signOut(); } catch (e) { console.warn("Supabase sign-out failed", e); }
    localStorage.removeItem("loggedUser");
    localStorage.removeItem("rihulaMemberSession");
    window.location.replace("login.html");
}

loadMemberData();
updateUnreadCount();
updateOnlineStatus(true);
if (typeof window.loadMyRank === "function") window.loadMyRank();

/* Restore the requested member screen when returning from a dedicated
   profile page. Without this check, the default dashboard overrides
   member.html#profileScreen and sends the member Home. */
const requestedMemberScreen = window.location.hash.replace(/^#/, "");

if (requestedMemberScreen === "historyScreen") {
    showHistory();
} else if (requestedMemberScreen === "profileScreen") {
    showProfile();
} else {
    showDashboard();
}
updateLastSeen();
loadOnlineMembers();

// Keep the personal savings card current after an admin records a contribution
// or withdrawal while the member remains on the dashboard.
setInterval(() => {
    const currentUser = JSON.parse(localStorage.getItem("loggedUser") || "null");
    if (currentUser && currentUser.phone) {
        loadSavingsStats(currentUser.phone);
    }
}, 15000);

window.addEventListener("pageshow", () => {
    const currentUser = JSON.parse(localStorage.getItem("loggedUser") || "null");
    if (currentUser && currentUser.phone) {
        loadSavingsStats(currentUser.phone);
    }
});

window.addEventListener("focus", () => {
    const currentUser = JSON.parse(localStorage.getItem("loggedUser") || "null");
    if (currentUser && currentUser.phone) {
        loadSavingsStats(currentUser.phone);
    }
});

setInterval(() => {
    updateLastSeen();
    loadOnlineMembers();
}, 30000); // Refresh every 30 seconds
function getRihulaMemberScreenIds() {
    return [
        "dashboardScreen",
        "historyScreen",
"profileScreen",
        "accountServicesScreen",
        "leadersScreen",
        "groupMembersScreen",
        "groupGoalScreen",
        "contributeScreen",
        "chatScreen",
        "aiScreen"
    ];
}

function hideAllMemberScreens() {
    getRihulaMemberScreenIds().forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;

        el.classList.remove("active");
        el.hidden = true;
        el.style.display = "none";
    });
}

function openMemberScreen(id, addHistory = true) {
    const screen = document.getElementById(id);

    if (!screen) {
        console.warn("RIHULA: Member screen not found:", id);
        return;
    }

    /* Always close every other member screen first. */
    hideAllMemberScreens();

    /* Open only the selected screen. */
    screen.hidden = false;
    screen.style.display = "block";
    screen.classList.add("active");

    document.querySelectorAll(".bottom-nav .nav-item").forEach(function (item) {
        item.classList.remove("is-active");
        item.removeAttribute("aria-current");
    });
    const navMap = { dashboardScreen: 0, contributeScreen: 1, historyScreen: 3, profileScreen: 4 };
    if (Object.prototype.hasOwnProperty.call(navMap, id)) {
        const activeItem = document.querySelectorAll(".bottom-nav .nav-item")[navMap[id]];
        if (activeItem) {
            activeItem.classList.add("is-active");
            activeItem.setAttribute("aria-current", "page");
        }
    }

    /* Keep Android/browser Back navigation working. */
    if (addHistory && !window.__rihulaHandlingPopState) {
        const state = { rihulaScreenId: id };
        if (!history.state || history.state.rihulaScreenId !== id) {
            history.pushState(state, "", "#" + id);
        }
    }

    window.scrollTo({ top: 0, behavior: "auto" });
}

function showHistory() {
    openMemberScreen("historyScreen");
    try {
        const user = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
        if (user.phone) loadContributionHistory(user.phone);
    } catch (error) {
        console.warn("RIHULA history refresh skipped:", error);
    }
}



async function showProfile() {
    openMemberScreen("profileScreen");

    let user = JSON.parse(localStorage.getItem("loggedUser"));
    if (!user) return;

    const { data } = await db.from("members").select("id,name,phone,email,auth_id,auth_user_id,role,status,photo_url,online,last_seen,goal,created_at,updated_at,is_admin,is_member,password_set,phone_normalized").eq("phone", user.phone).single();
    if (data) {
        user = data;
        localStorage.setItem("loggedUser", JSON.stringify(user));
    }

    const nameHeading = document.getElementById("passwordnName");
    if (nameHeading) nameHeading.textContent = user.name || "Member";
    const phoneHeading = document.getElementById("profileScreenPhone");
    if (phoneHeading) phoneHeading.textContent = user.phone || "";
    const nameInput = document.getElementById("profileNameInput");
    if (nameInput) nameInput.value = user.name || "";
    const phoneInput = document.getElementById("profilePhoneReadonly");
    if (phoneInput) phoneInput.value = user.phone || "";
    const memberId = user.member_id || user.memberId || user.membership_no || user.member_number || user.id || "Not assigned";
    const memberIdNode = document.getElementById("profileMembershipId");
    if (memberIdNode) memberIdNode.textContent = "Member ID: " + memberId;

    const status = document.getElementById("profileScreenStatus");
    if (status) {
        if (user.online) status.innerText = "🟢 Online";
        else if (user.last_seen) {
            const diffMinutes = Math.floor((new Date() - new Date(user.last_seen)) / 60000);
            if (diffMinutes < 1) status.innerText = "⏰ Last seen just now";
            else if (diffMinutes < 60) status.innerText = `⏰ Last seen ${diffMinutes} min ago`;
            else if (diffMinutes < 1440) status.innerText = `⏰ Last seen ${Math.floor(diffMinutes / 60)} hr ago`;
            else status.innerText = `⏰ Last seen ${Math.floor(diffMinutes / 1440)} day(s) ago`;
        } else status.innerText = "⚫ Offline";
    }

    const image = document.getElementById("profileScreenImage");
    if (image && user.photo_url) image.src = user.photo_url;
    const goal = document.getElementById("goalInput");
    if (goal) goal.value = user.goal || 5000;
    updateRihulaProfileCompletion(user);
    await loadPersonalCollectionSummary();
    await loadSavingsStats(user.phone);
    await loadSavingsIntelligence(user.phone);

    // Keep the premium identity-card figures tied to the existing member savings data.
    const savingsSource = document.getElementById("mySavings");
    const goalSource = document.getElementById("goalAmount");
    const savingsText = savingsSource ? savingsSource.textContent.trim() : "KSh 0";
    const goalValue = Number(user.goal || 5000);
    const savingsValue = Number(String(savingsText).replace(/[^0-9.]/g, "")) || 0;
    const safeGoal = Number.isFinite(goalValue) && goalValue > 0 ? goalValue : 5000;
    const percent = Math.min(100, Math.max(0, Math.round((savingsValue / safeGoal) * 100)));
    const cardSavings = document.getElementById("profileCardSavings");
    const cardGoal = document.getElementById("profileCardGoal");
    const cardPercent = document.getElementById("profileCardProgressText");
    const cardFill = document.getElementById("profileCardProgressFill");
    if (cardSavings) cardSavings.textContent = savingsText || "KSh 0";
    if (cardGoal) cardGoal.textContent = "KSh " + safeGoal.toLocaleString("en-KE");
    if (cardPercent) cardPercent.textContent = percent + "%";
    if (cardFill) cardFill.style.width = percent + "%";
}


function showAccountServices() {
    openMemberScreen("accountServicesScreen");
    try {
        const user = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
        if (user.phone) {
            if (typeof loadPersonalCollectionSummary === "function") loadPersonalCollectionSummary();
            if (typeof loadSavingsIntelligence === "function") loadSavingsIntelligence(user.phone);
        }
    } catch (error) {
        console.warn("RIHULA account services refresh skipped:", error);
    }
}

function updateRihulaProfileCompletion(user) {
    user = user || {};
    const language = localStorage.getItem("rihulaLanguage") || localStorage.getItem("language") || "en";
    const checks = [
        ["Full name", !!String(user.name || "").trim()],
        ["Phone number", !!String(user.phone || "").trim()],
        ["Profile photo", !!String(user.photo_url || "").trim()],
        ["Savings goal", Number(user.goal || 0) > 0],
        ["Language preference", !!language]
    ];
    const completed = checks.filter(item => item[1]).length;
    const percent = Math.round(completed / checks.length * 100);
    const percentNode = document.getElementById("profileCompletionPercent");
    const fill = document.getElementById("profileCompletionFill");
    const hint = document.getElementById("profileCompletionHint");
    const list = document.getElementById("profileCompletionItems");
    if (percentNode) percentNode.textContent = percent + "%";
    if (fill) fill.style.width = percent + "%";
    if (hint) hint.textContent = completed === checks.length ? "Your profile details are complete." : (checks.length - completed) + " item(s) left to complete your profile.";
    if (list) {
        list.replaceChildren();
        checks.forEach(([label, done]) => {
            const chip = document.createElement("span");
            chip.className = done ? "done" : "";
            chip.textContent = (done ? "✓ " : "○ ") + label;
            list.appendChild(chip);
        });
    }
}

async function saveMemberProfileDetails() {
    const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
    const input = document.getElementById("profileNameInput");
    const button = document.getElementById("saveProfileDetailsButton");
    const feedback = document.getElementById("profileDetailsStatus");
    const name = String(input && input.value || "").trim().replace(/\s+/g, " ");
    if (!user || !user.phone) {
        if (feedback) feedback.textContent = "Please sign in again before updating your profile.";
        return;
    }
    if (name.length < 2 || name.length > 100) {
        if (feedback) feedback.textContent = "Enter a valid full name (2–100 characters).";
        return;
    }
    if (button) { button.disabled = true; button.textContent = "Saving…"; }
    if (feedback) feedback.textContent = "";
    try {
        const { data, error } = await db.from("members").update({ name }).eq("phone", user.phone).select("name, phone").single();
        if (error) throw error;
        user.name = data && data.name ? data.name : name;
        localStorage.setItem("loggedUser", JSON.stringify(user));
        const heading = document.getElementById("passwordnName");
        const welcome = document.getElementById("welcomeName");
        if (heading) heading.textContent = user.name;
        if (welcome) welcome.textContent = "Welcome " + user.name;
        if (feedback) feedback.textContent = "Your profile name has been updated.";
        updateRihulaProfileCompletion(user);
        if (typeof showPopup === "function") showPopup("Profile details updated successfully.", "success");
    } catch (error) {
        console.error("RIHULA profile update failed:", error);
        if (feedback) feedback.textContent = error && error.message ? error.message : "Unable to update your profile. Please try again.";
    } finally {
        if (button) { button.disabled = false; button.textContent = "Save personal details"; }
    }
}

function showLeaders() {
    openMemberScreen("leadersScreen");
}

function showGroupMembers() {
    openMemberScreen("groupMembersScreen");
    loadGroupMembers();
}

// Association Members photo viewer. It is deliberately rendered inside
// #groupMembersScreen so it never becomes a page-level popup.
function openAssociationPhoto(src) {
    const overlay = document.getElementById("associationPhotoOverlay");
    const image = document.getElementById("associationPhotoImage");
    if (!overlay || !image || !src) return;

    image.src = src;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
}

function closeAssociationPhoto() {
    const overlay = document.getElementById("associationPhotoOverlay");
    const image = document.getElementById("associationPhotoImage");
    if (!overlay) return;

    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    if (image) image.src = "";
}

document.addEventListener("click", function (event) {
    const overlay = document.getElementById("associationPhotoOverlay");
    if (overlay && event.target === overlay) {
        closeAssociationPhoto();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeAssociationPhoto();
});

async function loadGroupMembers() {
    const { data, error } = await db.rpc("get_public_member_presence");
    const container = document.getElementById("membersContainer");
    if (!container) return;
    if (error) {
        container.innerHTML = `<p>${String(error.message || "Unable to load members.")}</p>`;
        return;
    }
    const leaderOrder = { chairperson: 1, chairman: 1, secretary: 2, treasurer: 3, organiser: 4, organizer: 4 };
    const rows = (data || []).slice().sort((a, b) => {
        const aOrder = leaderOrder[String(a.role || "").toLowerCase()] || 99;
        const bOrder = leaderOrder[String(b.role || "").toLowerCase()] || 99;
        return aOrder - bOrder || String(a.name || "").localeCompare(String(b.name || ""));
    });
    if (!rows.length) {
        container.innerHTML = "<p>No members found.</p>";
        return;
    }
    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#039;"}[c]));
    container.innerHTML = rows.map(member => `
      <div class="card">
        <img src="${esc(member.photo_url || "images/logo.jpg")}" class="leader-photo association-member-photo" alt="${esc(member.name || "Member")} photo" onclick="openAssociationPhoto(this.src)">
        <h3>${esc(member.name || "Member")}</h3>
        <p class="member-position">${esc(member.role || "Member")}</p>
        <p>${member.online === true ? "🟢 Online" : "⚫ Offline"}</p>
      </div>`).join("");
}

async function loadGroupGoal() {
    const money = value => "KSh " + Number(value || 0).toLocaleString("en-KE");
    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerText = value;
    };

    try {
        await window.waitForRihulaDb();

        /*
         * SECURITY/PRIVACY:
         * Group Goal is calculated server-side. The RPC returns aggregate
         * figures only and NEVER returns member names, personal goals or
         * individual contribution totals.
         */
        const { data, error } = await db.rpc("get_group_goal_summary");

        if (error) throw error;

        const summary = data || {};

        // New RPC contract: member_count is a server-side anonymous count.
        // Keep a small compatibility fallback for older RPC responses that
        // returned a numeric `members` value. Never read member names/goals
        // or individual contribution data in the browser.
        let memberCount = Number(summary.member_count);
        if (!Number.isFinite(memberCount) || memberCount < 0) {
            memberCount = Number(summary.members);
        }
        if (!Number.isFinite(memberCount) || memberCount < 0) {
            memberCount = 0;
        }

        const groupGoal = Number(summary.group_goal || 0);
        const collected = Number(summary.collected || 0);
        const remaining = Math.max(groupGoal - collected, 0);
        const percent = groupGoal > 0
            ? Math.round((collected / groupGoal) * 100)
            : 0;
        const progressPercent = Math.min(Math.max(percent, 0), 100);
        // Prefer the server-calculated average. If an older RPC does not
        // provide it, calculate only from anonymous group totals.
        let averageGoal = Number(summary.average_goal);
        if (!Number.isFinite(averageGoal) || averageGoal < 0) {
            averageGoal = memberCount > 0
                ? Math.round(groupGoal / memberCount)
                : 0;
        }

        // Keep only anonymous group-level data available to the UI.
        window.rihulaGroupGoalSummary = {
            group_goal: groupGoal,
            collected: collected,
            remaining: remaining,
            percent: percent,
            member_count: memberCount,
            average_goal: averageGoal,
            wednesday_collected: Number(summary.wednesday_collected || 0),
            saturday_collected: Number(summary.saturday_collected || 0),
            calculated_at: summary.calculated_at
        };

        // Dashboard Group Goal
        setText("groupGoal", money(groupGoal));
        setText("groupCollected", money(collected));
        setText("groupRemaining", money(remaining));
        setText("groupPercent", percent + "% Complete");
        const groupProgress = document.getElementById("groupProgress");
        if (groupProgress) groupProgress.style.width = progressPercent + "%";

        // Group Goal screen
        setText("groupGoalAmount", money(groupGoal));
        setText("groupGoalCollected", money(collected));
        setText("groupGoalRemaining", money(remaining));
        setText("groupGoalPercent", percent + "%");
        const goalProgress = document.getElementById("groupGoalProgress");
        if (goalProgress) goalProgress.style.width = progressPercent + "%";
        setText(
            "groupGoalComplete",
            `${percent}% Complete • ${memberCount.toLocaleString("en-KE")} members`
        );

        // Only anonymous group-level statistics are shown.
        setText("groupGoalMemberCount", memberCount.toLocaleString("en-KE"));
        setText("groupGoalAverage", money(averageGoal));

        renderContributionDaySummary(summary);

        console.log("RIHULA GROUP GOAL (ANONYMOUS)", {
            memberCount,
            averageGoal,
            groupGoal,
            collected,
            remaining,
            percent
        });
    } catch (error) {
        console.error("Group Goal Error:", error);

        setText("groupGoalAmount", "KSh —");
        setText("groupGoalCollected", "KSh —");
        setText("groupGoalRemaining", "KSh —");
        setText("groupGoalPercent", "—");
        setText("groupGoalMemberCount", "—");
        setText("groupGoalAverage", "KSh —");

        const goalProgress = document.getElementById("groupGoalProgress");
        if (goalProgress) goalProgress.style.width = "0%";
        const goalComplete = document.getElementById("groupGoalComplete");
        if (goalComplete) goalComplete.innerText = "Unable to load group goal";
    }
}

