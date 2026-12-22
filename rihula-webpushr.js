/* RIHULA <-> Webpushr subscriber identity bridge.
 * Only approved RIHULA members receive a RihulaAuthId custom attribute.
 * The attribute is browser-specific, so it is refreshed after every auth change.
 */
(function () {
  "use strict";

  const ATTRIBUTE = "RihulaAuthId";
  const SIGNED_OUT_VALUE = "signed-out";
  let lastLinkedId = null;
  let inFlight = null;
  let authSubscription = null;

  function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  async function waitForDb() {
    if (typeof window.waitForRihulaDb === "function") {
      await window.waitForRihulaDb();
    }
    for (let i = 0; i < 40; i++) {
      if (window.db?.auth) return window.db;
      await wait(250);
    }
    throw new Error("RIHULA database client did not initialize.");
  }

  function setAttribute(value) {
    if (typeof window.webpushr !== "function") return false;
    window.webpushr("attributes", { [ATTRIBUTE]: String(value).slice(0, 100) });
    return true;
  }

  async function syncIdentity() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      const db = await waitForDb();
      const { data: authData, error: authError } = await db.auth.getUser();
      const authUser = authData?.user;
      if (authError || !authUser?.id) {
        setAttribute(SIGNED_OUT_VALUE);
        lastLinkedId = null;
        return { linked: false, reason: "signed-out" };
      }

      const { data: member, error: memberError } = await db
        .from("members")
        .select("id, auth_id, is_member, is_admin, status")
        .eq("auth_id", authUser.id)
        .maybeSingle();

      if (memberError) throw memberError;
      const status = String(member?.status || "").trim().toLowerCase();
      const isApprovedMember = member?.is_member === true && status === "approved";
      const isActiveAdmin = member?.is_admin === true && !["blocked", "suspended", "inactive"].includes(status);
      if (!member || member.auth_id !== authUser.id || (!isApprovedMember && !isActiveAdmin)) {
        setAttribute(SIGNED_OUT_VALUE);
        lastLinkedId = null;
        return { linked: false, reason: "not-an-approved-member-or-active-admin" };
      }

      if (!setAttribute(authUser.id)) {
        return { linked: false, reason: "webpushr-sdk-not-ready" };
      }
      lastLinkedId = authUser.id;
      return { linked: true, authId: authUser.id };
    })();

    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  }

  // Webpushr calls this after its SDK is ready. The function is also safe to call again.
  window._webpushrScriptReady = function () {
    syncIdentity().catch(error => console.warn("RIHULA Webpushr identity sync failed:", error));
  };

  async function initialize() {
    try {
      const db = await waitForDb();
      await syncIdentity();
      if (!authSubscription) {
        const result = db.auth.onAuthStateChange((event, session) => {
          // Defer database work so the Supabase auth callback is not blocked.
          Promise.resolve().then(() => {
            if (session?.user?.id) return syncIdentity();
            setAttribute(SIGNED_OUT_VALUE);
            lastLinkedId = null;
            return { linked: false, reason: "signed-out" };
          }).catch(error => console.warn("RIHULA Webpushr auth refresh failed:", error));
        });
        authSubscription = result?.data?.subscription || null;
      }
      const refreshIdentity = () => {
        syncIdentity().catch(error => console.warn("RIHULA Webpushr identity refresh failed:", error));
      };
      window.addEventListener("focus", refreshIdentity);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refreshIdentity();
      });
      // Re-apply after the Webpushr permission prompt closes and a new subscription is created.
      [2500, 7000, 14000].forEach(delay => window.setTimeout(refreshIdentity, delay));
    } catch (error) {
      console.warn("RIHULA Webpushr bridge is waiting for a valid member session:", error);
    }
  }

  window.RihulaPush = {
    identify: syncIdentity,
    logout: () => {
      setAttribute(SIGNED_OUT_VALUE);
      lastLinkedId = null;
      return Promise.resolve(true);
    },
    testSelf: async () => {
      const db = await waitForDb();
      const { data, error } = await db.functions.invoke("webpushr-test-self", { body: {} });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Webpushr test notification was not accepted.");
      return data;
    },
    getDiagnostics: () => ({
      provider: "Webpushr",
      browserPermission: ("Notification" in window) ? Notification.permission : "unsupported",
      webpushrLoaded: typeof window.webpushr === "function",
      linked: !!lastLinkedId,
      authIdLinked: lastLinkedId || null
    })
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
