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

