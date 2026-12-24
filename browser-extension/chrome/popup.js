const enabled=document.getElementById("enabled");
const experimental=document.getElementById("experimental");
const status=document.getElementById("status");
chrome.storage.local.get({enabled:false,experimental:false}).then(v=>{enabled.checked=v.enabled;experimental.checked=v.experimental;});
enabled.addEventListener("change",()=>chrome.storage.local.set({enabled:enabled.checked}).then(()=>{status.textContent=enabled.checked?"Pilot включён":"Pilot выключен";}));
experimental.addEventListener("change",()=>chrome.storage.local.set({experimental:experimental.checked}).then(()=>{status.textContent=experimental.checked?"Экспериментальный режим включён":"Обычный режим";}));
