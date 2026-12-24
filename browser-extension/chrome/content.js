(() => {
  if (window.__ultronPilotInstalled) return;
  window.__ultronPilotInstalled = true;

  const APP_ORIGINS = new Set([
    "https://openultron.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
  ]);
  const RISKY = /\b(buy|pay|purchase|checkout|order|book|send|submit|publish|post|delete|remove|transfer|withdraw|deposit|subscribe|sign.?out|log.?out|password|payment|card|bank|confirm|accept|agree)\b/i;
  let cursor, panel;

  function showCursor() {
    if (!cursor) {
      cursor = document.createElement("div");
      cursor.id = "__ultron_pilot_cursor";
      Object.assign(cursor.style, {
        position: "fixed", left: "50%", top: "50%", width: "18px", height: "18px",
        border: "3px solid #ff2525", borderRadius: "50%", background: "rgba(255,30,30,.22)",
        boxShadow: "0 0 0 5px rgba(255,30,30,.12), 0 0 18px #ff2525",
        zIndex: "2147483647", pointerEvents: "none", transform: "translate(-50%,-50%)",
        display: "none"
      });
      document.documentElement.appendChild(cursor);
    }
    cursor.style.display = "block";
  }
  function hideCursor() { if (cursor) cursor.style.display = "none"; }
  function moveCursor(x, y) {
    showCursor();
    cursor.style.left = Math.max(0, Math.min(innerWidth, x)) + "px";
    cursor.style.top = Math.max(0, Math.min(innerHeight, y)) + "px";
  }
  function findText(text) {
    const wanted = String(text || "").trim().toLocaleLowerCase();
    if (!wanted) return null;
    const candidates = [...document.querySelectorAll('button,a,[role="button"],input[type="button"],input[type="submit"],[role="link"]')];
    return candidates.find(el => {
      const label = (el.innerText || el.value || el.getAttribute("aria-label") || el.title || "").trim().toLocaleLowerCase();
      return label === wanted || (label && label.includes(wanted));
    }) || null;
  }
  function findField(label) {
    const wanted = String(label || "").trim().toLocaleLowerCase();
    const fields = [...document.querySelectorAll("input:not([type=password]):not([type=hidden]),textarea,[contenteditable=true]")];
    return fields.find(el => {
      const id = el.id;
      const labelText = id ? document.querySelector('label[for="' + CSS.escape(id) + '"]')?.innerText : "";
      const name = [labelText, el.getAttribute("aria-label"), el.getAttribute("placeholder"), el.getAttribute("name")].join(" ").toLocaleLowerCase();
      return name.includes(wanted);
    }) || null;
  }
  function approval(action, detail) {
    return new Promise(resolve => {
      panel?.remove();
      panel = document.createElement("div");
      Object.assign(panel.style, {
        position:"fixed", right:"18px", bottom:"18px", zIndex:"2147483647",
        width:"min(360px,calc(100vw - 36px))", padding:"16px", borderRadius:"12px",
        background:"#15191f", color:"#fff", border:"1px solid #ff3030",
        boxShadow:"0 8px 32px #0008", font:"14px/1.45 system-ui,sans-serif"
      });
      const title = document.createElement("strong");
      title.textContent = "Ultron хочет выполнить действие";
      const desc = document.createElement("p");
      desc.textContent = detail;
      const buttons = document.createElement("div");
      Object.assign(buttons.style,{display:"flex",gap:"8px",justifyContent:"flex-end"});
      const deny = document.createElement("button");
      deny.textContent = "Запретить";
      const allow = document.createElement("button");
      allow.textContent = "Разрешить";
      for (const b of [deny,allow]) Object.assign(b.style,{padding:"8px 12px",borderRadius:"8px",border:"1px solid #555",cursor:"pointer"});
      allow.style.background="#b91c1c"; allow.style.color="#fff";
      deny.onclick=()=>{panel.remove();panel=null;resolve(false);};
      allow.onclick=()=>{panel.remove();panel=null;resolve(true);};
      buttons.append(deny,allow); panel.append(title,desc,buttons); document.documentElement.append(panel);
    });
  }
  async function execute(action) {
    const kind = action?.kind;
    let target, detail = "";
    if (kind === "click") {
      target = findText(action.text);
      if (!target) throw new Error("Не найдена кнопка или ссылка: " + action.text);
      detail = "Нажать «" + (action.text || "").slice(0,100) + "» на " + location.hostname + "?";
    } else if (kind === "type") {
      target = findField(action.field);
      if (!target) throw new Error("Не найдено поле: " + action.field);
      if (/password|passcode|pin|otp|cvv|card|bank/i.test((action.field || "") + " " + target.type)) throw new Error("Ввод паролей, кодов и платёжных данных заблокирован.");
      detail = "Ввести текст в поле «" + action.field + "» на " + location.hostname +
        (action.pressEnter ? " и отправить форму?" : "?");
    } else if (kind === "scroll") {
      detail = "Прокрутить страницу " + (action.direction === "up" ? "вверх" : "вниз") + "?";
    } else if (kind === "navigate") {
      const url = String(action.url || "").trim();
      let parsedUrl;
      try {
        parsedUrl = new URL(url);
      } catch {
        throw new Error("Укажи корректный полный адрес сайта.");
      }
      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        !parsedUrl.hostname ||
        parsedUrl.username ||
        parsedUrl.password
      ) {
        throw new Error("Разрешены только HTTP/HTTPS адреса без встроенных логина и пароля.");
      }
      action.url = parsedUrl.href;
      detail = "Открыть сайт " + parsedUrl.href + " в текущей вкладке Chrome?";
    } else if (kind === "read") {
      showCursor();
      const page = {title:document.title,url:location.href,text:(document.body?.innerText || "").slice(0,4000)};
      setTimeout(hideCursor,700);
      return page;
    } else {
      throw new Error("Неизвестная команда Pilot");
    }

    const prefs = await chrome.storage.local.get({ enabled:false, experimental:false });
    if (!prefs.enabled) throw new Error("Pilot выключен в расширении Chrome.");
    const highImpact = kind === "type" || kind === "navigate" || RISKY.test(action.text || "") || RISKY.test(action.field || "");
    const canSkip = prefs.experimental && !highImpact && kind === "scroll";
    if (!canSkip && !(await approval(action, detail))) return {cancelled:true};

    showCursor();
    try {
      if (kind === "click") {
        target.scrollIntoView({block:"center",inline:"center"});
        const r=target.getBoundingClientRect(); moveCursor(r.left+r.width/2,r.top+r.height/2);
        target.click();
      } else if (kind === "type") {
        target.scrollIntoView({block:"center"}); const r=target.getBoundingClientRect(); moveCursor(r.left+r.width/2,r.top+r.height/2);
        target.focus();
        const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target),"value")?.set;
        if (setter) setter.call(target,String(action.text || "")); else target.textContent=String(action.text || "");
        target.dispatchEvent(new Event("input",{bubbles:true})); target.dispatchEvent(new Event("change",{bubbles:true}));
        if (action.pressEnter) {
          if (target.form && typeof target.form.requestSubmit === "function") target.form.requestSubmit();
          else target.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true}));
        }
      } else if (kind === "navigate") {
        setTimeout(() => window.location.assign(String(action.url)), 180);
      } else {
        window.scrollBy({top:action.direction==="up"?-Math.max(250,innerHeight*.7):Math.max(250,innerHeight*.7),behavior:"smooth"});
      }
      return {ok:true,message:kind+" completed"};
    } finally { setTimeout(hideCursor,900); }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "ULTRON_PILOT_EXECUTE") {
      execute(message.action)
        .then(result => sendResponse({
          ok: !result?.cancelled,
          result,
          error: result?.cancelled ? "User cancelled the action." : ""
        }))
        .catch(error => sendResponse({ok:false,error:error.message}));
      return true;
    }
  });

  window.addEventListener("message", async event => {
    if (event.source !== window || !APP_ORIGINS.has(event.origin)) return;
    if (event.data?.type === "ULTRON_PILOT_PING") {
      chrome.runtime.sendMessage({type:"ULTRON_PILOT_STATUS"}, status => {
        window.postMessage({type:"ULTRON_PILOT_PONG",requestId:event.data.requestId,installed:!chrome.runtime.lastError,enabled:!!status?.enabled,experimental:!!status?.experimental},event.origin);
      });
      return;
    }
    if (event.data?.type !== "ULTRON_PILOT_COMMAND") return;
    const prefs = await chrome.storage.local.get({enabled:false});
    if (!prefs.enabled) {
      window.postMessage({type:"ULTRON_PILOT_RESULT",requestId:event.data.requestId,ok:false,error:"Pilot выключен в расширении Chrome."},event.origin);
      return;
    }
    chrome.runtime.sendMessage({type:"ULTRON_PILOT_DISPATCH",action:event.data.action,requestId:event.data.requestId},response=>{
      const value = response || {ok:false,error:"Нет ответа расширения"};
      window.postMessage({type:"ULTRON_PILOT_RESULT",requestId:event.data.requestId,ok:!!value.ok,result:value.result || {},error:value.error || value.result?.error || ""},event.origin);
    });
  });
})();
