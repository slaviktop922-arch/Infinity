const enabled=document.getElementById("enabled");
const experimental=document.getElementById("experimental");
const target=document.getElementById("target");
const status=document.getElementById("status");
const refresh=document.getElementById("refresh");
const use=document.getElementById("use");
function send(message){return new Promise(resolve=>chrome.runtime.sendMessage(message,response=>resolve(response||{})));}
async function loadTabs(){
  target.innerHTML="";
  const result=await send({type:"ULTRON_PILOT_LIST_TABS"});
  if(result.error){status.textContent=result.error;return;}
  if(!result.tabs?.length){target.add(new Option("Нет доступных вкладок сайтов",""));return;}
  target.add(new Option("Автоматически выбирать активную вкладку",""));
  for(const tab of result.tabs){
    const label=(tab.title||tab.url).slice(0,75);
    target.add(new Option(label,String(tab.id)));
  }
  if(result.targetTabId && [...target.options].some(option=>option.value===String(result.targetTabId))){
    target.value=String(result.targetTabId);
  }
}
chrome.storage.local.get({enabled:false,experimental:false}).then(v=>{enabled.checked=v.enabled;experimental.checked=v.experimental;});
enabled.addEventListener("change",()=>chrome.storage.local.set({enabled:enabled.checked}).then(()=>{status.textContent=enabled.checked?"Pilot включён":"Pilot выключен";}));
experimental.addEventListener("change",()=>chrome.storage.local.set({experimental:experimental.checked}).then(()=>{status.textContent=experimental.checked?"Экспериментальный режим включён":"Обычный режим";}));
refresh.addEventListener("click",loadTabs);
use.addEventListener("click",async()=>{
  if(!target.value){await chrome.storage.local.remove("targetTabId");status.textContent="Автовыбор вкладки включён.";return;}
  const result=await send({type:"ULTRON_PILOT_SET_TARGET",tabId:Number(target.value)});
  status.textContent=result.ok?"Выбрано: "+result.title:(result.error||"Не удалось выбрать вкладку.");
});
loadTabs();
