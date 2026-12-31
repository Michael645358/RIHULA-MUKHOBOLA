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
