/* RIHULA member-device push registration (OneSignal Web SDK v16). */
(function () {
  "use strict";

  const APP_ID = "526ea036-d4e4-44b7-9ae1-2469f5593831";
  const APP_SCOPE = new URL("./", window.location.href).pathname;
  const SERVICE_WORKER_PATH = new URL("OneSignalSDKWorker.js", window.location.href).pathname;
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
      '<button type="button" id="rihulaPushDismiss" aria-label="Dismiss notification prompt">×</button>' +
      '<details id="rihulaPushDiagnostics"><summary>Connection diagnostics</summary><pre id="rihulaPushDiagnosticValues">Reading device details…</pre></details>';

    const style = document.createElement("style");
    style.id = "rihulaPushPromptStyles";
    style.textContent = `
      #rihulaPushPrompt{position:fixed;right:12px;bottom:calc(88px + env(safe-area-inset-bottom));z-index:99990;
        width:min(390px,calc(100vw - 24px));box-sizing:border-box;display:grid;grid-template-columns:1fr auto;
        gap:10px 12px;align-items:center;padding:14px 42px 14px 15px;border-radius:17px;
        background:#0b6623;color:#fff;box-shadow:0 12px 34px rgba(0,0,0,.24);font:14px/1.35 system-ui,sans-serif}
      #rihulaPushPrompt .rihula-push-copy{display:grid;gap:4px;min-width:0}
      #rihulaPushPrompt strong{font-size:13px}
      #rihulaPushPrompt span{font-size:12px;opacity:.92}
      #rihulaPushEnable{border:0;border-radius:11px;padding:10px 12px;background:#fff;color:#0b6623;font-weight:800;font-size:12px;cursor:pointer}
      #rihulaPushEnable:disabled{opacity:.75;cursor:default}
      #rihulaPushDismiss{position:absolute;right:9px;top:7px;border:0;background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer}
      #rihulaPushDiagnostics{grid-column:1/-1;border-top:1px solid rgba(255,255,255,.25);padding-top:8px;font-size:11px}
      #rihulaPushDiagnostics summary{cursor:pointer;font-weight:700}
      #rihulaPushDiagnosticValues{white-space:pre-wrap;overflow-wrap:anywhere;margin:7px 0 0;font:10px/1.45 ui-monospace,monospace;color:#fff;opacity:.95}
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

    const subscription = oneSignal.User?.PushSubscription;
    const optedIn = !!subscription?.optedIn;
    const actualExternalId = String(oneSignal.User?.externalId || "");
    const subscriptionId = String(subscription?.id || "");
    const identityMatches = !!currentUserId && actualExternalId === String(currentUserId);
    const fullyLinked = optedIn && !!subscriptionId && identityMatches;

    const diagnostic = document.getElementById("rihulaPushDiagnosticValues");
    if (diagnostic) {
      diagnostic.textContent = [
        "Browser permission: " + (("Notification" in window) ? Notification.permission : "unsupported"),
        "Push opted in: " + String(optedIn),
        "Subscription ID: " + (subscriptionId || "not available"),
        "OneSignal external ID: " + (actualExternalId || "not available"),
        "Expected RIHULA Auth ID: " + (currentUserId || "not verified"),
        "Identity match: " + String(identityMatches)
      ].join("\n");
    }

    if (fullyLinked) {
      enableButton.textContent = "Notifications enabled";
      enableButton.disabled = true;
      setStatus("This phone is subscribed and its OneSignal identity matches your RIHULA account.");
      return;
    }

    if (optedIn) {
      enableButton.textContent = "Retry account link";
      enableButton.disabled = false;
      setStatus("This phone is subscribed, but OneSignal has not confirmed the RIHULA account identity. Open Connection diagnostics below.");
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

      const { data, error } = await window.db.auth.getUser();
      const authUserId = data?.user?.id;
      if (error || !authUserId) {
        currentUserId = null;
        refreshPanel();
        return false;
      }

      const { data: member, error: memberError } = await window.db
        .from("members")
        .select("id, auth_id, is_member, status")
        .eq("auth_id", authUserId)
        .maybeSingle();

      if (memberError || !member || member.is_member !== true || member.status !== "approved" || member.auth_id !== authUserId) {
        console.warn("RIHULA member verification failed; OneSignal identity was not linked.", memberError);
        currentUserId = null;
        refreshPanel();
        return false;
      }

      if (force || currentUserId !== authUserId || String(oneSignal.User?.externalId || "") !== String(authUserId)) {
        await oneSignal.login(String(authUserId));
        currentUserId = String(authUserId);
      }

      let actualExternalId = String(oneSignal.User?.externalId || "");
      for (let attempt = 0; attempt < 10 && actualExternalId !== String(authUserId); attempt++) {
        await new Promise(resolve => setTimeout(resolve, 400));
        actualExternalId = String(oneSignal.User?.externalId || "");
      }

      renderPanel();
      refreshPanel();
      return actualExternalId === String(authUserId);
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
        setStatus("Phone permission is enabled, but OneSignal has not confirmed your RIHULA account identity. Open Connection diagnostics below.");
        enableButton.disabled = false;
      } else if (!oneSignal.User?.PushSubscription?.optedIn) {
        setStatus("Your account identity is linked. Phone subscription is still completing; keep this page open briefly.");
        enableButton.disabled = false;
      }
    } catch (error) {
      setStatus(error?.message || "Could not enable notifications. Please try again.");
      enableButton.disabled = false;
    }
  }

  async function initialize() {
    // Show a visible status panel even if the SDK or service worker fails.
    renderPanel();
    setStatus("Connecting to RIHULA phone notifications…");

    if (!("serviceWorker" in navigator)) {
      setStatus("This browser does not support web push. Open RIHULA in Chrome on Android.");
      return;
    }

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    let sdkInitialized = false;
    window.OneSignalDeferred.push(async function (OneSignal) {
      sdkInitialized = true;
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
          getSubscription: () => oneSignal?.User?.PushSubscription || null,
          getDiagnostics: () => ({
            browserPermission: ("Notification" in window) ? Notification.permission : "unsupported",
            optedIn: !!oneSignal?.User?.PushSubscription?.optedIn,
            subscriptionId: oneSignal?.User?.PushSubscription?.id || null,
            externalId: oneSignal?.User?.externalId || null,
            expectedRihulaAuthId: currentUserId
          })
        };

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

    window.setTimeout(() => {
      if (!sdkInitialized || !oneSignal) {
        renderPanel();
        if (!oneSignal) setStatus("OneSignal has not connected yet. Check your internet connection, then reload RIHULA. If this continues, send us the browser console error.");
      }
    }, 10000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
