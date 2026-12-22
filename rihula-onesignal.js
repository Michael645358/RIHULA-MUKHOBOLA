/* RIHULA member-device push registration (OneSignal Web SDK v16). */
(function () {
  "use strict";

  const APP_ID = "526ea036-d4e4-44b7-9ae1-2469f5593831";
  const APP_SCOPE = new URL("./", window.location.href).pathname;
  const SERVICE_WORKER_PATH = new URL("sw.js", window.location.href).pathname;
  let oneSignal = null;
  let currentUserId = null;
  let identifyInFlight = null;
  let panel = null;
  let enableButton = null;
  let statusText = null;

  function setStatus(message) {
    if (statusText) statusText.textContent = message;
  }

  function renderPanel() {
    if (panel || !document.body) return;
    panel = document.createElement("aside");
    panel.id = "rihulaPushPrompt";
    panel.setAttribute("aria-label", "RIHULA phone notifications");
    panel.innerHTML =
      '<div class="rihula-push-copy">' +
        '<strong>RIHULA phone notifications</strong>' +
        '<span id="rihulaPushStatus">Get important association updates on this phone.</span>' +
      '</div>' +
      '<button type="button" id="rihulaPushEnable">Enable notifications</button>' +
      '<button type="button" id="rihulaPushDismiss" aria-label="Dismiss notification prompt">×</button>';
    const style = document.createElement("style");
    style.id = "rihulaPushPromptStyles";
    style.textContent = `
      #rihulaPushPrompt{position:fixed;right:12px;bottom:calc(88px + env(safe-area-inset-bottom));z-index:99990;
        width:min(360px,calc(100vw - 24px));box-sizing:border-box;display:grid;grid-template-columns:1fr auto;
        gap:10px 12px;align-items:center;padding:14px 42px 14px 15px;border-radius:17px;
        background:#0b6623;color:#fff;box-shadow:0 12px 34px rgba(0,0,0,.24);font:14px/1.35 system-ui,sans-serif}
      #rihulaPushPrompt .rihula-push-copy{display:grid;gap:4px;min-width:0}
      #rihulaPushPrompt strong{font-size:13px}
      #rihulaPushPrompt span{font-size:12px;opacity:.92}
      #rihulaPushEnable{border:0;border-radius:11px;padding:10px 12px;background:#fff;color:#0b6623;font-weight:800;font-size:12px;cursor:pointer}
      #rihulaPushEnable:disabled{opacity:.75;cursor:default}
      #rihulaPushDismiss{position:absolute;right:9px;top:7px;border:0;background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer}
      @media(max-width:420px){#rihulaPushPrompt{right:8px;bottom:calc(82px + env(safe-area-inset-bottom));width:calc(100vw - 16px)}}
    `;
    document.head.appendChild(style);
    document.body.appendChild(panel);
    enableButton = document.getElementById("rihulaPushEnable");
    statusText = document.getElementById("rihulaPushStatus");
    enableButton.addEventListener("click", enableNotifications);
    document.getElementById("rihulaPushDismiss").addEventListener("click", () => {
      panel.remove();
      panel = null;
    });
  }

  function refreshPanel() {
    if (!oneSignal || !enableButton) return;

    const optedIn = !!oneSignal.User?.PushSubscription?.optedIn;

    if (optedIn && currentUserId) {
      enableButton.textContent = "Notifications enabled";
      enableButton.disabled = true;
      setStatus("This phone is subscribed and linked to your RIHULA account.");
      return;
    }

    if (optedIn && !currentUserId) {
      enableButton.textContent = "Link RIHULA account";
      enableButton.disabled = false;
      setStatus("This browser is subscribed, but the member account link is not confirmed. Tap to link it.");
      return;
    }

    if ("Notification" in window && Notification.permission === "denied") {
      enableButton.textContent = "Permission blocked";
      enableButton.disabled = true;
      setStatus("Notifications are blocked. Open Chrome → Site settings → Notifications, allow RIHULA, then reload this page.");
      return;
    }

    enableButton.textContent = "Enable notifications";
    enableButton.disabled = false;
    setStatus("Receive important RIHULA updates on this phone.");
  }

  async function identifyMember(force = false) {
    if (!oneSignal) return false;
    if (identifyInFlight) return identifyInFlight;

    identifyInFlight = (async () => {
      if (typeof window.waitForRihulaDb === "function") {
        try { await window.waitForRihulaDb(); }
        catch (error) {
          console.warn("RIHULA database is not ready for push identity linking:", error);
          return false;
        }
      }

      if (!window.db?.auth) return false;

      // Supabase Auth is the source of truth. Do not block identity linking
      // because old localStorage member data is stale or out of date.
      const { data, error } = await window.db.auth.getUser();
      const authUserId = data?.user?.id;
      if (error || !authUserId) {
        currentUserId = null;
        refreshPanel();
        return false;
      }

      // Confirm this authenticated account is a real RIHULA member before
      // assigning its UUID as the OneSignal external_id.
      const { data: member, error: memberError } = await window.db
        .from("members")
        .select("id, auth_id, is_member")
        .eq("auth_id", authUserId)
        .maybeSingle();

      if (memberError || !member || member.is_member !== true || member.auth_id !== authUserId) {
        console.warn("RIHULA member verification failed; OneSignal identity was not linked.", memberError);
        currentUserId = null;
        refreshPanel();
        return false;
      }

      if (force || currentUserId !== authUserId) {
        await oneSignal.login(String(authUserId));
        currentUserId = authUserId;
      }

      renderPanel();
      refreshPanel();
      return true;
    })();

    try {
      return await identifyInFlight;
    } catch (error) {
      console.warn("RIHULA OneSignal member identity could not be linked:", error);
      return false;
    } finally {
      identifyInFlight = null;
    }
  }

  async function enableNotifications() {
    if (!oneSignal || !enableButton) return;
    enableButton.disabled = true;
    setStatus("Checking your RIHULA account and notification permission…");

    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        throw new Error("This browser does not support web push. Open RIHULA in Chrome on Android.");
      }

      if (Notification.permission !== "granted") {
        await oneSignal.Notifications.requestPermission();
      }

      if (Notification.permission !== "granted") {
        throw new Error("Permission was not granted. Allow notifications for this website in Chrome settings.");
      }

      await oneSignal.User.PushSubscription.optIn();
      const identified = await identifyMember(true);
      refreshPanel();

      if (!identified) {
        setStatus("Phone permission is enabled, but your RIHULA account could not be linked. Sign in again and retry.");
        enableButton.disabled = false;
      } else if (!oneSignal.User?.PushSubscription?.optedIn) {
        setStatus("Your account is linked. Phone subscription is still completing; keep this page open briefly.");
        enableButton.disabled = false;
      }
    } catch (error) {
      setStatus(error?.message || "Could not enable notifications. Please try again.");
      enableButton.disabled = false;
    }
  }

  async function initialize() {
    if (!("serviceWorker" in navigator)) return;

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.init({
          appId: APP_ID,
          serviceWorkerPath: SERVICE_WORKER_PATH,
          serviceWorkerParam: { scope: APP_SCOPE }
        });

        oneSignal = OneSignal;
        renderPanel();

        window.RihulaPush = {
          identify: identifyMember,
          enable: enableNotifications,
          logout: async () => {
            if (oneSignal && currentUserId) {
              await oneSignal.logout();
              currentUserId = null;
              refreshPanel();
            }
          },
          getSubscription: () => oneSignal?.User?.PushSubscription || null
        };

        // Register recovery listeners before the first identity attempt. A
        // failed first attempt must not prevent later retries.
        OneSignal.User.PushSubscription.addEventListener("change", () => {
          refreshPanel();
          if (OneSignal.User?.PushSubscription?.optedIn) {
            identifyMember(true).catch(error => console.warn("RIHULA OneSignal identity refresh failed:", error));
          }
        });

        window.addEventListener("focus", () => {
          identifyMember(true).catch(error => console.warn("RIHULA OneSignal identity refresh failed:", error));
        });

        window.db?.auth?.onAuthStateChange((event, session) => {
          if (session?.user?.id) {
            identifyMember(true).catch(error => console.warn("RIHULA OneSignal auth identity refresh failed:", error));
          } else if (currentUserId) {
            OneSignal.logout().catch(error => console.warn("RIHULA OneSignal logout failed:", error));
            currentUserId = null;
            refreshPanel();
          }
        });

        await identifyMember();
        refreshPanel();
      } catch (error) {
        console.error("RIHULA OneSignal initialization failed:", error);
        renderPanel();
        setStatus("RIHULA phone notifications could not initialize. Reload the page and try again.");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
