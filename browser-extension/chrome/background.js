const RISKY = /\\b(buy|pay|purchase|checkout|order|book|send|submit|publish|post|delete|remove|transfer|withdraw|deposit|subscribe|sign.?out|log.?out|password|payment|card|bank)\\b/i;
let lastNonUltronTabId = null;

// The MV3 worker can be suspended between actions. Restore the last usable tab
// so returning to the Ultron tab does not make Pilot lose its target.
chrome.storage.session.get({lastNonUltronTabId:null}).then(({lastNonUltronTabId:id}) => {
  if (Number.isInteger(id)) lastNonUltronTabId = id;
}).catch(() => {});

chrome.tabs.onActivated.addListener(async ({tabId}) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!/openultron\\.onrender\\.com/.test(tab.url || "") && !/^(chrome|edge|about):/.test(tab.url || "")) {
      lastNonUltronTabId = tabId;
      await chrome.storage.session.set({lastNonUltronTabId:tabId});
    }
  } catch {}
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const saved = await chrome.storage.local.get({targetTabId:null});
  if (saved.targetTabId === tabId) await chrome.storage.local.remove("targetTabId");
  if (lastNonUltronTabId === tabId) lastNonUltronTabId = null;
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "ULTRON_PILOT_LIST_TABS") {
    (async () => {
      const tabs = await chrome.tabs.query({});
      const usable = tabs
        .filter(tab => tab.id && /^https?:/.test(tab.url || "") && !/openultron\\.onrender\\.com/.test(tab.url || ""))
        .map(tab => ({id:tab.id,title:tab.title || tab.url,url:tab.url,active:!!tab.active,windowId:tab.windowId}));
      const saved = await chrome.storage.local.get({targetTabId:null});
      sendResponse({tabs:usable,targetTabId:saved.targetTabId});
    })().catch(error => sendResponse({tabs:[],targetTabId:null,error:error.message}));
    return true;
  }
  if (message?.type === "ULTRON_PILOT_SET_TARGET") {
    (async () => {
      const tab = await chrome.tabs.get(Number(message.tabId));
      if (!tab.id || !/^https?:/.test(tab.url || "") || /openultron\\.onrender\\.com/.test(tab.url || "")) {
        throw new Error("Выбери обычную вкладку сайта, не вкладку Ultron.");
      }
      await chrome.storage.local.set({targetTabId:tab.id});
      sendResponse({ok:true,targetTabId:tab.id,title:tab.title || tab.url});
    })().catch(error => sendResponse({ok:false,error:error.message}));
    return true;
  }
  if (message?.type === "ULTRON_PILOT_DISPATCH") {
    (async () => {
      const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const saved = await chrome.storage.local.get({targetTabId:null,experimental:false});
      let tab = null;
      if (saved.targetTabId) {
        try { tab = await chrome.tabs.get(saved.targetTabId); } catch {
          await chrome.storage.local.remove("targetTabId");
        }
      }
      if (!tab && active && !/openultron\\.onrender\\.com/.test(active.url || "")) tab = active;
      if (!tab && lastNonUltronTabId) {
        try { tab = await chrome.tabs.get(lastNonUltronTabId); } catch {}
      }
      if (!tab?.id) throw new Error("Сначала выбери вкладку приложения в меню расширения Ultron Pilot.");
      if (!/^https?:/.test(tab.url || "")) throw new Error("Эту страницу Chrome нельзя контролировать.");

      // Approval dialogs are rendered inside the target page. If that page is
      // in the background, the user cannot see or answer them and the brain waits
      // until its command times out. Bring it forward before every action that
      // requires approval. Read-only and explicitly opted-in background scrolling
      // can continue without switching tabs.
      const kind = message.action?.kind;
      const needsApproval = kind !== "read" && !(kind === "scroll" && saved.experimental);
      if (needsApproval) {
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
      sendResponse({ ...(result || { ok: false, error: "Страница не вернула результат." }), tabId: tab.id, title: tab.title || tab.url });
    })().catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "ULTRON_PILOT_STATUS") {
    chrome.storage.local.get({ enabled: false, experimental: false, targetTabId:null }).then(sendResponse);
    return true;
  }
});
