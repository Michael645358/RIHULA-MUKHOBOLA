/* RIHULA Webpushr site-wide loader.
 * Webpushr uses the existing RIHULA PWA worker; it must not register a second worker.
 */
(function (w, d) {
  "use strict";
  // Prevent duplicate SDK setup and duplicate event/worker initialization if this file is included twice.
  if (w.__rihulaWebpushrLoaderStarted) return;
  w.__rihulaWebpushrLoaderStarted = true;
  if (typeof w.webpushr !== "undefined") return;
  w.webpushr = w.webpushr || function () {
    (w.webpushr.q = w.webpushr.q || []).push(arguments);
  };
  var firstScript = d.getElementsByTagName("script")[0];
  var script = d.createElement("script");
  script.id = "webpushr-jssdk";
  script.async = true;
  script.src = "https://cdn.webpushr.com/app.min.js";
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    (d.head || d.body).appendChild(script);
  }
  // One registration owner for the root-scope PWA + Webpushr worker.
  if ("serviceWorker" in navigator) {
    w.__rihulaServiceWorkerRegistration = w.__rihulaServiceWorkerRegistration ||
      navigator.serviceWorker.register(new URL("sw.js", document.baseURI).href)
        .catch(function (error) {
          w.__rihulaServiceWorkerRegistration = null;
          console.warn("RIHULA service worker registration failed:", error);
          throw error;
        });
  }
  w.RihulaWebpushr = {
    sendToMember: async function (targetAuthId, title, message, targetUrl) {
      for (var attempt = 0; attempt < 40 && !w.db?.functions; attempt++) {
        await new Promise(function (resolve) { setTimeout(resolve, 250); });
      }
      if (!w.db?.functions) throw new Error("RIHULA Supabase client is not ready.");
      var result = await w.db.functions.invoke("webpushr-send-to-member", {
        body: {
          target_auth_id: String(targetAuthId || ""),
          title: String(title || ""),
          message: String(message || ""),
          target_url: targetUrl || new URL("member.html", document.baseURI).href
        }
      });
      if (result.error) throw result.error;
      if (!result.data?.success) throw new Error(result.data?.error || "Webpushr did not accept the notification.");
      return result.data;
    }
  };
  w.webpushr("setup", {
    key: "BK6lKK5Q8y1BRnOafW7x5jHkCRWVGRHTFC7k3tW8D-Rb5NbuNH_Dfw31NhGgZv0FtHdm6NUaotmV3a1cPpcxexo",
    sw: "none"
  });
})(window, document);
