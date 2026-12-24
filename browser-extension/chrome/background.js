const RISKY = /\b(buy|pay|purchase|checkout|order|book|send|submit|publish|post|delete|remove|transfer|withdraw|deposit|subscribe|sign.?out|log.?out|password|payment|card|bank)\b/i;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "ULTRON_PILOT_DISPATCH") {
    (async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tab?.id) throw new Error("No active Chrome tab found");
      if (!/^https?:/.test(tab.url || "")) throw new Error("This Chrome page cannot be controlled");
      const result = await chrome.tabs.sendMessage(tab.id, {
        type: "ULTRON_PILOT_EXECUTE",
        action: message.action,
        requestId: message.requestId
      });
      sendResponse({ ...(result || { ok: false, error: "The target page did not return a result." }), tabId: tab.id, title: tab.title || tab.url });
    })().catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "ULTRON_PILOT_STATUS") {
    chrome.storage.local.get({ enabled: false, experimental: false }).then(sendResponse);
    return true;
  }
});
