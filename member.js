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
                date: row.created_at, displayDate: row.created_at,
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
                    ? formatActualContributionDate(row.displayDate)
                    : formatActualContributionDate(row.displayDate);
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

function togglePasswordVisibility() {

    const fields = [
        "currentPassword",
        "newPassword",
        "confirmPassword"
    ];

    fields.forEach(id => {

        const input = document.getElementById(id);

        input.type =
            input.type === "password"
            ? "text"
            : "password";

    });

}
async function uploadProfilePhoto() {
    const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
    const input = document.getElementById("photoUpload");
    const button = document.getElementById("uploadPhotoButton");

    if (!user || !input || !input.files || !input.files[0]) {
        showPopup("Please choose a photo first.", "warning");
        return;
    }

    const file = input.files[0];
    const fileNameLower = (file.name || "").toLowerCase();
    const looksLikeImage = (file.type || "").startsWith("image/") ||
        /\.(jpe?g|png|webp|gif|bmp|svg|avif|heic|heif|tif|tiff)$/i.test(fileNameLower);

    if (!looksLikeImage) {
        showPopup("Please select an image file.", "warning");
        input.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showPopup("Photo must be less than 5MB.", "warning");
        input.value = "";
        return;
    }

    if (button) {
        button.disabled = true;
        button.innerText = "⏳ Preparing photo...";
    }

    let temporaryUrl = null;

    try {
        let sourceBlob = file;
        const isHeic = /image\/hei[cf]/i.test(file.type || "") ||
            /\.(heic|heif)$/i.test(fileNameLower);

        if (isHeic) {
            if (typeof window.heic2any !== "function") {
                throw new Error("HEIC converter did not load. Check your internet connection and reload the page.");
            }
            const converted = await window.heic2any({
                blob: file,
                toType: "image/jpeg",
                quality: 0.9
            });
            sourceBlob = Array.isArray(converted) ? converted[0] : converted;
        }

        let bitmap;
        try {
            bitmap = await createImageBitmap(sourceBlob);
        } catch (decodeError) {
            temporaryUrl = URL.createObjectURL(sourceBlob);
            bitmap = await new Promise((resolve, reject) => {
                const image = new Image();
                image.onload = () => resolve(image);
                image.onerror = () => reject(new Error("This image format could not be decoded on this phone."));
                image.src = temporaryUrl;
            });
        }

        const width = bitmap.width || bitmap.naturalWidth;
        const height = bitmap.height || bitmap.naturalHeight;
        if (!width || !height) throw new Error("The selected image is invalid or unsupported.");

        const maxDimension = 2000;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Your browser could not prepare this image.");

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        if (typeof bitmap.close === "function") bitmap.close();

        const jpegBlob = await new Promise((resolve, reject) => {
            canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not convert this image to JPEG.")), "image/jpeg", 0.9);
        });

        if (jpegBlob.size > 5 * 1024 * 1024) {
            throw new Error("The converted photo is still larger than 5MB. Please choose a smaller image.");
        }

        const { data: { user: authUser }, error: authError } = await db.auth.getUser();
        if (authError || !authUser) {
            showPopup("Your login session has expired. Please log in again.", "error");
            return;
        }

        const memberId = user.id || user.member_id || user.memberId;
        if (!memberId) {
            console.error("RIHULA MEMBER DATA:", user);
            showPopup("Your member account could not be identified.", "error");
            return;
        }

        if (button) button.innerText = "⏳ Uploading photo...";

        const storagePath = `members/${memberId}/${Date.now()}.jpg`;
        const { error: uploadError } = await db.storage
            .from("profile-pictures")
            .upload(storagePath, jpegBlob, {
                cacheControl: "3600",
                contentType: "image/jpeg",
                upsert: true
            });

        if (uploadError) {
            console.error("PROFILE PHOTO STORAGE ERROR:", uploadError);
            showPopup(uploadError.message || "Photo upload failed. Please try again.", "error");
            return;
        }

        const { data: publicData } = db.storage
            .from("profile-pictures")
            .getPublicUrl(storagePath);
        const photoUrl = publicData && publicData.publicUrl;

        if (!photoUrl) {
            showPopup("Photo uploaded but its URL could not be created.", "error");
            return;
        }

        const { error: updateError } = await db
            .from("members")
            .update({ photo_url: photoUrl })
            .eq("id", memberId);

        if (updateError) {
            console.error("PROFILE DATABASE ERROR:", updateError);
            showPopup("Photo uploaded, but could not save it to your profile.", "error");
            return;
        }

        user.photo_url = photoUrl;
        localStorage.setItem("loggedUser", JSON.stringify(user));

        const displayUrl = photoUrl + "?t=" + Date.now();
        const profileImage = document.getElementById("profileImage");
        const profileScreenImage = document.getElementById("profileScreenImage");
        if (profileImage) profileImage.src = displayUrl;
        if (profileScreenImage) profileScreenImage.src = displayUrl;

        input.value = "";
        if (typeof updateRihulaProfileCompletion === "function") {
            updateRihulaProfileCompletion(user);
        }
        showPopup("Profile photo updated successfully!", "success");

    } catch (error) {
        console.error("PROFILE PHOTO ERROR:", error);
        showPopup(error && error.message ? error.message : "Something went wrong while uploading the photo.", "error");
    } finally {
        if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);
        if (button) {
            button.disabled = false;
            button.innerText = "📷 Upload Profile Photo";
        }
    }
}
async function saveGoal() {

    const user =
        JSON.parse(localStorage.getItem("loggedUser"));

    const goal =
        Number(document.getElementById("goalInput").value);

    if (!goal || goal <= 0) {
        showPopup("Enter a valid goal amount");
        return;
    }

    const { error } = await db
        .from("members")
        .update({ goal: goal })
        .eq("phone", user.phone);

    if (error) {
        showPopup(error.message);
        return;
    }

    user.goal = goal;
    updateRihulaProfileCompletion(user);

    localStorage.setItem(
        "loggedUser",
        JSON.stringify(user)
    );

    showPopup("Goal updated successfully");

    loadSavingsStats(user.phone);
    loadSavingsIntelligence(user.phone);
}
function scrollToBottom() {
    const container =
        document.getElementById("chatMessages");

    if (container) {
        container.scrollTop =
            container.scrollHeight;
    }
}

function showAI() {
    openMemberScreen("aiScreen");
}


function showDashboard() {
    openMemberScreen("dashboardScreen", true);
}

function showRanks() {
    openMemberScreen("dashboardScreen", true);
    const rank = document.getElementById("myRank");
    if (rank) rank.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* One native Android/browser Back stack for member screens and bottom tabs. */
(function installRihulaMemberBackNavigation() {
    if (window.__rihulaMemberBackNavigationInstalled) return;
    window.__rihulaMemberBackNavigationInstalled = true;

    const validScreens = new Set(getRihulaMemberScreenIds());
    const initialScreen = document.querySelector("#dashboardScreen.active") ? "dashboardScreen" : "dashboardScreen";
    if (!history.state || !history.state.rihulaScreenId) {
        history.replaceState({ ...(history.state || {}), rihulaScreenId: initialScreen }, "", location.pathname + location.search + "#" + initialScreen);
    }

    window.addEventListener("popstate", function (event) {
        const target = event.state && event.state.rihulaScreenId;
        if (target && validScreens.has(target)) {
            window.__rihulaHandlingPopState = true;
            try {
                openMemberScreen(target, false);
                if (target === "historyScreen") {
                    try {
                        const user = JSON.parse(localStorage.getItem("loggedUser") || "null") || {};
                        if (user.phone && typeof loadContributionHistory === "function") loadContributionHistory(user.phone);
                    } catch (_) {}
                }
            } finally {
                window.__rihulaHandlingPopState = false;
            }
            return;
        }

        /* At the dashboard, keep the app in place unless the member confirms exit. */
        const leave = window.confirm("Do you want to leave RIHULA?");
        if (leave) {
            window.location.href = "index.html";
        } else {
            history.pushState({ rihulaScreenId: "dashboardScreen" }, "", location.pathname + location.search + "#dashboardScreen");
            openMemberScreen("dashboardScreen", false);
        }
    });
})();

function showChat() {
    openMemberScreen("chatScreen");
    const unread = document.getElementById("unreadBadge");
    if (unread) unread.style.display = "none";
    loadMessages();
    loadOnlineMembers();
    scrollToBottom();
}

async function sendMessage() {

    const user =
        JSON.parse(localStorage.getItem("loggedUser"));

    const message =
        document.getElementById("chatMessage").value;

    if (!message) {
        showPopup("Type a message");
        return;
    }

    try {
        const { data, error } = await db.functions.invoke("community-chat-send", { body: { message } });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || "Your message could not be sent.");
        document.getElementById("chatMessage").value = "";
        await loadMessages();
    } catch (error) {
        showPopup(error?.message || "Your message could not be sent.");
    }
}
let mediaRecorder;
let audioChunks = [];
async function startRecording() {

    try {

        const stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true
            });

        mediaRecorder = new MediaRecorder(stream);

        audioChunks = [];

        mediaRecorder.ondataavailable = event => {
            audioChunks.push(event.data);
        };

    mediaRecorder.onstop = async () => {

    const audioBlob = new Blob(audioChunks, {
        type: "audio/webm"
    });

    const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
    if (!user?.auth_id) {
        showPopup("Please sign in again before sending a voice message.");
        return;
    }
    const fileName = `${user.auth_id}/voice_${Date.now()}.webm`;

const { error } = await db.storage
    .from("voice-notes")
    .upload(fileName, audioBlob, { contentType: "audio/webm", upsert: false });
    
    if (error) {
        showPopup("Upload failed");
        console.error(error);
        return;
    }
const { data: publicUrlData } = db.storage
    .from("voice-notes")
    .getPublicUrl(fileName);

const audioUrl = publicUrlData.publicUrl;
    console.log("Voice URL:", audioUrl);

    const { data: sent, error: msgError } = await db.functions.invoke("community-chat-send", {
    body: { message: "", audio_url: audioUrl }
});

if (msgError || !sent?.success) {
    console.error(msgError || sent?.error);
    showPopup(sent?.error || "Failed to send voice message.");
} else {
    showPopup("Voice message sent.");
    await loadMessages();
}
};

        mediaRecorder.start();

        const btn = document.getElementById("recordBtn");
btn.innerHTML = "🔴 Recording";
btn.style.background = "#dc2626";

        document.getElementById("recordBtn").onclick =
            stopRecording;

    } catch (err) {

        showPopup("Microphone permission denied");

    }
}

function stopRecording() {

    mediaRecorder.stop();

    const btn = document.getElementById("recordBtn");
btn.innerHTML = "🎤";
btn.style.background = "#15803d";

    document.getElementById("recordBtn").onclick =
        startRecording;
}
async function loadMessages() {
const user =
        JSON.parse(localStorage.getItem("loggedUser"));

    const { data, error } = await db
        .from("messages")
        .select("id,sender_auth_id,name,message,audio_url,photo_url,status,created_at")
        .order("created_at", { ascending: true });

    if (error) {
        showPopup(error.message);
        return;
    }

    const container =
        document.getElementById("chatMessages");

    if (!container) return;

    container.innerHTML = "";

    data.forEach(item => {

        const mine =
            !!user.auth_id && String(item.sender_auth_id || "") === String(user.auth_id);

        const time =
            new Date(item.created_at)
            .toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });


        container.innerHTML += `
        <div class="chat-message ${mine ? 'my-msg' : 'other-msg'}"
     onmousedown="startHold(${item.id}, decodeURIComponent('${encodeURIComponent(item.message || "")}'))"
     onmouseup="cancelHold()"
     ontouchstart="startHold(${item.id}, decodeURIComponent('${encodeURIComponent(item.message || "")}'))"
     ontouchend="cancelHold()">

            <div class="chat-header">
    <img src="${item.photo_url || 'images/logo.jpg'}" class="chat-avatar">
    <h4>${item.name}</h4>
</div>

            ${item.audio_url ? `<audio controls style="width:100%;"><source src="${item.audio_url}" type="audio/webm"></audio>` : `<p>${item.message || ""}</p>`}


            <div class="chat-footer">
                <span class="chat-time">${time}</span>
                ${mine ? `
                <span class="chat-status">
                    ${item.status === "read" ? "✓✓" : "✓"}
                </span>
                ` : ''}
            </div>

        </div>
        `;
    });

    container.scrollTop = container.scrollHeight;
    if (user?.auth_id) localStorage.setItem(`rihulaChatLastRead:${user.auth_id}`, new Date().toISOString());
    updateUnreadCount();
}
/*
setInterval(() => {

    updateUnreadCount();

    const chatScreen =
        document.getElementById("chatScreen");

        if (
    chatScreen &&
    chatScreen.style.display === "block"
) {
    loadMessages();
    loadOnlineMembers();
}

}, 5000);
*/
async function updateUnreadCount() {
    try { await window.waitForRihulaDb(); }
    catch (error) { console.warn("RIHULA: Database not ready yet.", error.message); return; }

    const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
    if (!user?.auth_id) return;
    const lastRead = localStorage.getItem(`rihulaChatLastRead:${user.auth_id}`) || "1970-01-01T00:00:00.000Z";
    const { data, error } = await db.from("messages")
        .select("id")
        .neq("sender_auth_id", user.auth_id)
        .gt("created_at", lastRead);
    if (error) return;
    const badge = document.getElementById("unreadBadge");
    if (!badge) return;
    const count = data ? data.length : 0;
    badge.innerText = count;
    badge.style.display = count > 0 ? "flex" : "none";
}

async function updateOnlineStatus(isOnline) {
    try {
        await window.waitForRihulaDb();
    } catch (error) {
        console.warn("RIHULA: Database not ready yet.", error.message);
        return;
    }


    const user =
        JSON.parse(localStorage.getItem("loggedUser"));

    if (!user) return;

    await db
        .from("members")
        .update({
            online: isOnline,
            last_seen: new Date().toISOString()
        })
        .eq("phone", user.phone);
}
async function loadOnlineMembers() {
    try { await window.waitForRihulaDb(); }
    catch (error) { console.warn("RIHULA: Database not ready yet.", error.message); return; }

    const { data, error } = await db.rpc("get_public_member_presence");
    if (error) return;
    const container = document.getElementById("onlineMembers");
    if (!container) return;
    container.innerHTML = "";

    (data || []).forEach(member => {
        let status = "⚫ Offline";
        if (member.last_seen) {
            const diffMinutes = Math.max(0, Math.floor((Date.now() - new Date(member.last_seen)) / 60000));
            if (member.online === true) status = "🟢 Online";
            else if (diffMinutes < 60) status = `${diffMinutes} min ago`;
            else if (diffMinutes < 1440) status = `${Math.floor(diffMinutes / 60)} hr ago`;
            else status = `${Math.floor(diffMinutes / 1440)} day(s) ago`;
        }
        const name = String(member.name || "Member");
        const photo = String(member.photo_url || "images/logo.jpg");
        const firstName = name.split(/\s+/)[0];
        const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#039;"}[c]));
        container.insertAdjacentHTML("beforeend", `
          <div class="online-user" onclick="showMemberStatus('${esc(name)}','${esc(photo)}','${esc(member.last_seen || "")}')">
            <div style="position:relative;display:inline-block;">
              <img src="${esc(photo)}" class="online-avatar" alt="">
              ${member.online === true ? '<span style="position:absolute;bottom:2px;right:2px;width:12px;height:12px;background:#22c55e;border:2px solid white;border-radius:50%;"></span>' : ""}
            </div>
            <small>${esc(firstName)}</small>
            <div><strong>${esc(firstName)}</strong><br><small>${esc(status)}</small></div>
          </div>`);
    });
}

async function loadOfflineMembers() {
    const { data, error } = await db.rpc("get_public_member_presence");
    if (error) return;
    return (data || []).filter(member => member.online !== true);
}

async function deleteMessage(id) {
    const confirmDelete = await showConfirm("Delete this message? This cannot be undone.", { title: "Delete message", confirmText: "Delete", danger: true });
    if (!confirmDelete) return;
    try {
        const { data, error } = await db.functions.invoke("community-chat-delete", { body: { message_id: Number(id) } });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || "You can delete only messages you sent.");
        await loadMessages();
    } catch (error) {
        showPopup(error?.message || "The message could not be deleted.");
    }
}

async function updateLastSeen() {
    try {
        await window.waitForRihulaDb();
    } catch (error) {
        console.warn("RIHULA: Database not ready yet.", error.message);
        return;
    }


    const user = JSON.parse(localStorage.getItem("loggedUser"));

    if (!user) return;

    await db
        .from("members")
        .update({
            last_seen: new Date().toISOString()
        })
        .eq("phone", user.phone);
}
function showMemberStatus(name, photo, lastSeen) {

    let status = "⚫ Offline";

    if (lastSeen) {

        const diffMinutes = Math.floor(
            (Date.now() - new Date(lastSeen)) / 60000
        );

        if (diffMinutes < 5) {
            status = "🟢 Online";
        } else if (diffMinutes < 60) {
            status = `⏰ Last seen ${diffMinutes} min ago`;
        } else if (diffMinutes < 1440) {
            status = `⏰ Last seen ${Math.floor(diffMinutes / 60)} hr ago`;
        } else {
            status = `⏰ Last seen ${Math.floor(diffMinutes / 1440)} day(s) ago`;
        }
    }

    document.getElementById("popupPhoto").src = photo;
    document.getElementById("popupName").innerText = name;
    document.getElementById("popupStatus").innerText = status;

    document.getElementById("memberStatusPopup").style.display = "flex";
}

function closeMemberStatus() {
    document.getElementById("memberStatusPopup").style.display = "none";

    document.getElementById("memberStatusPopup").onclick = function(e) {
    if (e.target === this) {
        closeMemberStatus();
    }
};
}

let selectedMessageId = null;
let selectedMessageText = "";

function showMessageMenu(id, text) {
    selectedMessageId = id;
    selectedMessageText = text || "";
    const menu = document.getElementById("messageMenu");
    if (!menu) return;
    menu.style.display = "block";
    menu.setAttribute("role", "menu");
}

function closeMessageMenu() {

    document.getElementById("messageMenu")
        .style.display = "none";
}

async function deleteSelectedMessage() {
    try {
        const { data, error } = await db.functions.invoke("community-chat-delete", {
            body: { message_id: Number(selectedMessageId) }
        });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || "You can delete only messages you sent.");
        closeMessageMenu();
        await loadMessages();
    } catch (error) {
        showPopup(error?.message || "The message could not be deleted.");
    }
}

async function copySelectedMessage() {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(selectedMessageText || "");
        } else {
            const area = document.createElement("textarea");
            area.value = selectedMessageText || "";
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }
        showPopup("Message copied", "success");
    } catch (error) {
        console.error(error);
        showPopup("Could not copy this message.", "error");
    }
    closeMessageMenu();
}
let holdTimer;

function startHold(id, text) {

    holdTimer = setTimeout(() => {
        showMessageMenu(id, text);
    }, 800); // hold for 0.8 seconds
}
function cancelHold() {

    clearTimeout(holdTimer);
}



// CONTRIBUTION REMINDER



function filterMembers() {

    const input = document
        .getElementById("memberSearch")
        .value
        .toLowerCase();

    const cards = document
        .querySelectorAll("#membersContainer .card");

    cards.forEach(card => {

        const text = card.innerText.toLowerCase();

        if (text.includes(input)) {
            card.style.display = "flex";
        } else {
            card.style.display = "none";
        }

    });

}


/**
 * RIHULA M-PESA STK Push
 * Calls the deployed Supabase Edge Function using the current member session.
 * The server remains responsible for verifying membership and recording confirmed payments.
 */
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
                date: item.created_at,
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
                const date = formatActualContributionDate(item.date);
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
