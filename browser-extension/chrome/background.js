const RISKY = /\b(buy|pay|purchase|checkout|order|book|send|submit|publish|post|delete|remove|transfer|withdraw|deposit|subscribe|sign.?out|log.?out|password|payment|card|bank)\b/i;
let lastNonUltronTabId = null;
chrome.tabs.onActivated.addListener(async ({tabId}) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!/openultron\.onrender\.com/.test(tab.url || "") && !/^(chrome|edge|about):/.test(tab.url || "")) {
      lastNonUltronTabId = tabId;
      await chrome.storage.session.set({lastNonUltronTabId:tabId});
    }
  } catch {}
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "ULTRON_PILOT_DISPATCH") {
    (async () => {
      const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      let tab = active;
      if (/openultron\.onrender\.com/.test(active?.url || "")) {
        const saved = await chrome.storage.session.get({lastNonUltronTabId});
        const candidate = saved.lastNonUltronTabId || lastNonUltronTabId;
        if (candidate) {
          try { tab = await chrome.tabs.get(candidate); } catch { tab = active; }
        }
      }
      if (!tab?.id) throw new Error("No active Chrome tab found");
      if (!/^https?:/.test(tab.url || "")) throw new Error("This Chrome page cannot be controlled");
      if (tab.id !== active?.id) {
        await chrome.windows.update(tab.windowId, {focused:true});
        await chrome.tabs.update(tab.id, {active:true});
      }
      let result;
      try {
        result = await chrome.tabs.sendMessage(tab.id, {
          type: "ULTRON_PILOT_EXECUTE", action: message.action, requestId: message.requestId
        });
      } catch {
        await chrome.scripting.executeScript({target:{tabId:tab.id},files:["content.js"]});
        result = await chrome.tabs.sendMessage(tab.id, {
          type: "ULTRON_PILOT_EXECUTE", action: message.action, requestId: message.requestId
        });
      }
      sendResponse({ ...(result || { ok: false, error: "The target page did not return a result." }), tabId: tab.id, title: tab.title || tab.url });
    })().catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "ULTRON_PILOT_STATUS") {
    chrome.storage.local.get({ enabled: false, experimental: false }).then(sendResponse);
    return true;
  }
});
