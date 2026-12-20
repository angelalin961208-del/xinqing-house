/* 心晴小屋｜原生 JavaScript */
(() => {
  "use strict";
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = "xinqingHouse_v1";
  const defaultData = { journals: [], gratitude: [], letters: [] };
  let data = loadData();
  let currentMode = "listen";
  let selectedDiscovery = "";
  let breathTimer = null;
  let breathPhase = 0;
  let breathRemaining = 0;

  function loadData(){
    try { return {...defaultData, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")}; }
    catch(e){ return structuredClone(defaultData); }
  }
  function saveData(){
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; }
    catch(e){ toast("儲存失敗，可能是瀏覽器空間不足。"); return false; }
  }
  function toast(message){
    const el=$("#toast"); el.textContent=message; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2400);
  }
  function escapeHTML(value=""){
    return String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function today(){ return new Date().toLocaleDateString("en-CA"); }

  // Page navigation
  function showPage(id){
    const page = $("#"+id);
    if(!page) return;
    $$(".page").forEach(p=>p.classList.toggle("active",p.id===id));
    $$(".main-nav a").forEach(a=>a.classList.toggle("active",a.dataset.page===id));
    $("#mainNav").classList.remove("open"); $("#menuToggle").setAttribute("aria-expanded","false");
    window.scrollTo({top:0,behavior:"smooth"});
    if(id==="journal") renderJournals();
    if(id==="selfcare") {renderGratitude();renderLetters();}
  }
  document.addEventListener("click",e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link){
      const id=link.getAttribute("href").slice(1);
      if($("#"+id)?.classList.contains("page")){e.preventDefault();history.pushState(null,"","#"+id);showPage(id);}
    }
  });
  window.addEventListener("popstate",()=>showPage(location.hash.slice(1)||"home"));
  $("#menuToggle").addEventListener("click",()=>{
    const open=$("#mainNav").classList.toggle("open");
    $("#menuToggle").setAttribute("aria-expanded",String(open));
  });
  showPage(location.hash.slice(1)||"home");

  // Daily quote
  const quotes=["慢慢來也沒關係，你正在用自己的步調前進。","今天不需要做到全部，完成一小步也值得肯定。","情緒沒有對錯，每一份感受都值得被理解。","休息不是停下來，而是照顧繼續前進的自己。","你可以同時感到害怕，也願意嘗試。"];
  $("#dailyQuote").textContent=quotes[new Date().getDate()%quotes.length];

  // Journal CRUD
  $("#journalDate").value=today();
  let chosenEmotion="平靜";
  $("#journalEmotionPicker").addEventListener("click",e=>{
    const btn=e.target.closest("[data-emotion]"); if(!btn)return;
    chosenEmotion=btn.dataset.emotion; $("#journalEmotion").value=chosenEmotion;
    $$(".emotion-option").forEach(b=>b.classList.toggle("selected",b===btn));
  });
  $("#journalIntensity").addEventListener("input",e=>$("#intensityValue").textContent=e.target.value);
  $("#journalForm").addEventListener("submit",e=>{
    e.preventDefault();
    const id=$("#journalId").value || String(Date.now());
    const entry={id,date:$("#journalDate").value,emotion:chosenEmotion,intensity:Number($("#journalIntensity").value),event:$("#journalEvent").value.trim(),thought:$("#journalThought").value.trim(),support:$("#journalSupport").value.trim()};
    if(!entry.date){$("#journalFeedback").textContent="請選擇日期。";return;}
    const idx=data.journals.findIndex(x=>x.id===id);
    if(idx>=0)data.journals[idx]=entry;else data.journals.unshift(entry);
    if(saveData()){resetJournalForm();renderJournals();$("#journalFeedback").textContent="紀錄已保存在這個瀏覽器。";}
  });
  function resetJournalForm(){
    $("#journalForm").reset();$("#journalId").value="";$("#journalDate").value=today();$("#journalIntensity").value=3;$("#intensityValue").textContent="3";
    chosenEmotion="平靜";$("#journalEmotion").value=chosenEmotion;$$(".emotion-option").forEach(b=>b.classList.toggle("selected",b.dataset.emotion===chosenEmotion));$("#journalFormTitle").textContent="寫下今天的心情";
  }
  $("#journalReset").addEventListener("click",resetJournalForm);
  $("#journalSearch").addEventListener("input",renderJournals);
  $("#journalList").addEventListener("click",e=>{
    const btn=e.target.closest("[data-action]");if(!btn)return;
    const item=data.journals.find(x=>x.id===btn.dataset.id);if(!item)return;
    if(btn.dataset.action==="edit"){
      $("#journalId").value=item.id;$("#journalDate").value=item.date;chosenEmotion=item.emotion;$("#journalEmotion").value=item.emotion;
      $$(".emotion-option").forEach(b=>b.classList.toggle("selected",b.dataset.emotion===item.emotion));
      $("#journalIntensity").value=item.intensity;$("#intensityValue").textContent=item.intensity;
      $("#journalEvent").value=item.event;$("#journalThought").value=item.thought;$("#journalSupport").value=item.support;
      $("#journalFormTitle").textContent="修改這篇日記";$("#journalForm").scrollIntoView({behavior:"smooth",block:"start"});
    }else if(btn.dataset.action==="delete" && confirm("確定刪除這篇日記嗎？")){
      data.journals=data.journals.filter(x=>x.id!==item.id);saveData();renderJournals();toast("日記已刪除。");
    }
  });
  function renderJournals(){
    const query=($("#journalSearch").value||"").toLowerCase();
    const list=data.journals.filter(x=>[x.date,x.emotion,x.event,x.thought,x.support].join(" ").toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date));
    $("#journalCount").textContent=`${data.journals.length} 篇`;
    $("#journalList").innerHTML=list.length?list.map(x=>`<article class="journal-item"><div class="journal-item-head"><strong>${escapeHTML(x.emotion)} · ${escapeHTML(x.date)}</strong><small>強度 ${x.intensity}/5</small></div><p>${escapeHTML(x.event||x.thought||"（沒有文字內容）").slice(0,180)}</p><div class="item-actions"><button class="text-button" data-action="edit" data-id="${escapeHTML(x.id)}">修改</button><button class="text-button danger-text" data-action="delete" data-id="${escapeHTML(x.id)}">刪除</button></div></article>`).join(""):`<div class="empty-state">沒有找到紀錄。<br>你可以試試其他關鍵字。</div>`;
    renderMood();
  }
  function renderMood(){
    const recent=[...data.journals].sort((a,b)=>a.date.localeCompare(b.date)).slice(-7);
    const counts={};data.journals.forEach(x=>counts[x.emotion]=(counts[x.emotion]||0)+1);
    $("#moodSummary").innerHTML=Object.keys(counts).length?Object.entries(counts).map(([k,v])=>`<span class="mood-pill">${escapeHTML(k)} ${v} 次</span>`).join(""):"<span class='muted'>累積日記後，這裡會顯示心情紀錄。</span>";
    const emoji={開心:"😊",平靜:"😌",難過:"🥺",焦慮:"😟",生氣:"😠",疲憊:"😴",孤單:"🌧️",害怕:"😨",迷惘:"🌫️"};
    $("#moodChart").innerHTML=recent.length?recent.map(x=>`<div class="chart-column" title="${escapeHTML(x.date)} ${escapeHTML(x.emotion)} 強度 ${x.intensity}"><div class="chart-bar" style="height:${x.intensity*18}%"></div><small>${emoji[x.emotion]||"•"}</small><small>${escapeHTML(x.date.slice(5))}</small></div>`).join(""):"<div class='empty-state'>目前沒有足夠的紀錄可以回顧。</div>";
  }

  // Emotion discovery
  const discoveryContent={
    "焦慮":["最近有什麼事情讓你感到擔心？","這份擔心是否影響到你的日常生活？","有沒有一件現在可以慢慢處理的小事？"],
    "難過":["最近是否發生了讓你感到失落的事情？","你希望有人陪伴，還是想先獨自整理心情？","有沒有什麼事情能讓你感受到一點安慰？"],
    "開心":["今天有什麼讓你感到開心？","你想把這份感覺分享給誰嗎？","有什麼方式可以留住這個美好時刻？"],
    "生氣":["是什麼事情讓你感到不舒服或不公平？","這份情緒可能正在提醒你什麼？","現在怎麼做能讓自己和周遭都更安全、舒服？"],
    "孤單":["你想念的是某個人，還是一種被理解的感覺？","有沒有一位你願意試著聯絡的人？","現在有什麼活動能讓你感覺多一點連結？"],
    "害怕":["你最擔心的部分是什麼？","此刻有什麼能讓你感到比較安心？","有沒有可信任的人可以陪你一起面對？"],
    "疲憊":["最近是不是承擔了很多事情？","你有多久沒有好好休息了？","今天有哪件事可以先暫緩或請人幫忙？"],
    "迷惘":["目前最讓你不確定的是哪個部分？","有什麼是你已經知道、可以先確認的？","下一個很小、沒有壓力的步驟會是什麼？"],
    "平靜":["此刻有什麼讓你感到安定？","你想如何延續這份平靜？","有什麼值得為今天的自己記下來？"],
    "不確定":["如果不急著命名，身體或心裡有什麼感覺？","這份感覺比較接近沉重、緊繃，還是空白？","你現在希望有人陪伴，還是需要一點空間？"]
  };
  const careTips={"焦慮":"試著把擔心寫下來，挑一件現在能處理的小事；也可以找信任的人一起想。","難過":"允許自己有情緒，找一個舒服的方式休息或向信任的人表達需要。","生氣":"先讓自己離開衝突、回到安全的地方，再思考如何表達界線。","疲憊":"如果可以，先減少一件非必要的事，補充水分並安排休息。"};
  $("#discoveryGrid").addEventListener("click",e=>{
    const btn=e.target.closest("[data-feeling]");if(!btn)return;
    selectedDiscovery=btn.dataset.feeling;$$("[data-feeling]").forEach(b=>b.classList.toggle("selected",b===btn));
    const qs=discoveryContent[selectedDiscovery]||discoveryContent["不確定"];
    $("#discoveryResult").innerHTML=`<h3>${escapeHTML(selectedDiscovery)}，謝謝你留意自己的感受。</h3><ul>${qs.map(q=>`<li>${escapeHTML(q)}</li>`).join("")}</ul><p><strong>給自己的小提醒：</strong>${escapeHTML(careTips[selectedDiscovery]||"先依照自己的步調來，不需要急著改變感受。若需要，也可以找信任的人聊聊。")}</p><button class="btn btn-secondary" id="saveFeeling">把這份心情記到日記</button>`;
  });
  $("#discoveryResult").addEventListener("click",e=>{
    if(e.target.id==="saveFeeling"){chosenEmotion=selectedDiscovery;$("#journalEmotion").value=chosenEmotion;showPage("journal");$$(".emotion-option").forEach(b=>b.classList.toggle("selected",b.dataset.emotion===chosenEmotion));toast("已幫你選好情緒，還可以繼續填寫日記。");}
  });

  // AI listening room: deliberately local demo responses only
  const modeOpeners={listen:"謝謝你願意把這些話說出來。聽起來，這件事對你有一定的份量。",organize:"我們可以慢慢整理，不用一次找到答案。先從你最在意的部分開始就好。",advice:"我可以提供一些一般性的想法，你可以挑選適合自己的部分，不需要勉強照做。",professional:"如果你想了解專業協助，這是一個值得認真看待的選擇。你可以先從了解諮商流程開始。"};
  const responseSets={
    listen:["我有在讀你分享的內容。這件事似乎讓你有不少感受。你想多說一點，還是希望先停在這裡？","聽起來你可能同時有好幾種感受。你不必急著整理好，我們可以先從你最想說的地方開始。","謝謝你告訴我。你希望此刻有人單純聽你說，還是想一起看看這件事？"],
    organize:["如果把事情分開看，哪一部分是已經發生的事，哪一部分是你正在擔心的可能性？","我們可以先找出最困擾你的那一點。你覺得目前最需要被理解的是什麼？","你剛剛提到的內容裡，哪一件事是現在最想先處理的？"],
    advice:["可以先試著把事情縮小成一個今天做得到的小步驟，也可以找一位信任的人一起討論。你覺得哪個方向比較可行？","如果現在不適合立刻處理，也可以先照顧基本需要，例如休息、吃點東西或暫時離開讓你緊繃的環境。","建議不一定要馬上採用。你可以先想想：什麼做法最符合你目前的狀況與安全？"],
    professional:["你可以先了解心理師的資格、服務方式、費用與保密原則，再決定是否預約。","若困擾持續影響睡眠、學習、人際或日常生活，尋求合格心理師或醫療專業人員的協助是可以考慮的選擇。","如果你願意，也可以先向學校輔導室、可信任的成年人或合格服務機構詢問。"]
  };
  function addChat(text,who){
    const node=document.createElement("div");node.className=`chat-message ${who}`;
    const avatar=document.createElement("span");avatar.className="avatar";avatar.textContent=who==="bot"?"小屋":"你";
    const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
    node.append(avatar,bubble);$("#chatWindow").append(node);$("#chatWindow").scrollTop=$("#chatWindow").scrollHeight;
  }
  $("#chatModes").addEventListener("click",e=>{
    const btn=e.target.closest("[data-mode]");if(!btn)return;
    currentMode=btn.dataset.mode;$$(".mode-btn").forEach(b=>b.classList.toggle("active",b===btn));
    addChat(modeOpeners[currentMode],"bot");
  });
  // 示範版安全提示：只做簡單字詞比對，不能取代真人評估或緊急服務。
  const urgentSafetyPhrases=["想傷害自己","傷害自己","不想活","不想繼續活","想自殺","要自殺","想傷害別人","傷害別人","想殺人","現在不安全","有人要傷害我"];
  function needsImmediateSupport(message){
    const normalized=message.replace(/[\s，。！？、,.!?]/g,"").toLowerCase();
    return urgentSafetyPhrases.some(phrase=>normalized.includes(phrase.replace(/[\s，。！？、,.!?]/g,"")));
  }
  $("#chatForm").addEventListener("submit",e=>{
    e.preventDefault();const text=$("#chatInput").value.trim();if(!text)return;
    addChat(text,"user");$("#chatInput").value="";
    if(needsImmediateSupport(text)){
      const safetyReply="謝謝你願意告訴我。現在先不要獨自承擔這件事，請優先確保自己和身邊人的安全，立即找一位可信任的人陪在身邊。如果你或他人正處於立即危險，請在台灣撥打 119（緊急救護）或 110（警察），也可以前往急診。你也可以撥打 1925 安心專線尋求真人支持。這個示範網站無法判斷風險，也不能代替緊急服務；請不要只依靠 AI 或網站。";
      setTimeout(()=>addChat(safetyReply,"bot"),250);
      return;
    }
    const replies=responseSets[currentMode];const reply=replies[Math.floor(Math.random()*replies.length)];
    setTimeout(()=>addChat(reply,"bot"),350);
  });
  $("#clearChat").addEventListener("click",()=>{
    $("#chatWindow").innerHTML="";addChat("這次對話已清除。你可以重新開始，或先休息一下。","bot");
  });

  // Breathing practice (gentle 4s in / 5s out, user can stop)
  $("#breathStart").addEventListener("click",()=>{
    if(breathTimer)return;breathPhase=0;breathRemaining=4;$("#breathStart").disabled=true;$("#breathStop").disabled=false;
    runBreathPhase();
    breathTimer=setInterval(()=>{
      breathRemaining--;
      if(breathRemaining<=0){breathPhase=1-breathPhase;breathRemaining=breathPhase===0?4:5;runBreathPhase();}
      else $("#breathCounter").textContent=`${breathPhase===0?"吸氣":"吐氣"} · ${breathRemaining} 秒`;
    },1000);
  });
  function runBreathPhase(){
    const circle=$("#breathCircle");circle.classList.toggle("inhale",breathPhase===0);circle.classList.toggle("exhale",breathPhase===1);
    $("#breathText").textContent=breathPhase===0?"慢慢吸氣":"慢慢吐氣";
    $("#breathCounter").textContent=`${breathPhase===0?"吸氣":"吐氣"} · ${breathRemaining} 秒`;
  }
  function stopBreath(){
    clearInterval(breathTimer);breathTimer=null;$("#breathStart").disabled=false;$("#breathStop").disabled=true;
    $("#breathCircle").classList.remove("inhale","exhale");$("#breathText").textContent="準備好了嗎？";$("#breathCounter").textContent="練習已結束，記得依照舒適程度呼吸。";
  }
  $("#breathStop").addEventListener("click",stopBreath);

  // Gratitude and future letters
  $("#saveGratitude").addEventListener("click",()=>{
    const text=$("#gratitudeInput").value.trim();if(!text){$("#gratitudeFeedback").textContent="先寫下一件小事吧。";return;}
    data.gratitude.unshift({id:String(Date.now()),date:today(),text});if(saveData()){$("#gratitudeInput").value="";$("#gratitudeFeedback").textContent="已保存。";renderGratitude();}
  });
  function renderGratitude(){
    $("#gratitudeList").innerHTML=data.gratitude.slice(0,5).map(x=>`<div class="mini-entry">${escapeHTML(x.text)}<small>${escapeHTML(x.date)}</small></div>`).join("");
  }
  $("#letterDate").min=today();
  $("#saveLetter").addEventListener("click",()=>{
    const date=$("#letterDate").value,text=$("#letterText").value.trim();
    if(!date||!text){$("#letterFeedback").textContent="請填寫閱讀日期與信件內容。";return;}
    data.letters.unshift({id:String(Date.now()),date,text,created:today()});if(saveData()){$("#letterDate").value="";$("#letterText").value="";$("#letterFeedback").textContent="這封信已保存在這個瀏覽器。";renderLetters();}
  });
  function renderLetters(){
    $("#letterList").innerHTML=data.letters.map(x=>`<div class="mini-entry"><strong>預計閱讀：${escapeHTML(x.date)}</strong><p>${new Date(x.date+"T00:00:00")<=new Date()?escapeHTML(x.text):"這封信還沒到預定閱讀日期。"} </p><small>建立於 ${escapeHTML(x.created)}</small><button class="text-button danger-text" data-delete-letter="${escapeHTML(x.id)}">刪除</button></div>`).join("");
  }
  $("#letterList").addEventListener("click",e=>{
    const btn=e.target.closest("[data-delete-letter]");if(!btn)return;
    if(confirm("確定刪除這封信嗎？")){data.letters=data.letters.filter(x=>x.id!==btn.dataset.deleteLetter);saveData();renderLetters();toast("信件已刪除。");}
  });

  // Resource search and category filter
  let activeCategory="全部";
  function filterResources(){
    const q=$("#resourceSearch").value.trim().toLowerCase();
    $$(".resource-card").forEach(card=>{
      const matchCategory=activeCategory==="全部"||card.dataset.category===activeCategory;
      const matchText=card.textContent.toLowerCase().includes(q);
      card.classList.toggle("hidden",!(matchCategory&&matchText));
    });
  }
  $("#resourceSearch").addEventListener("input",filterResources);
  $("#resourceFilters").addEventListener("click",e=>{
    const btn=e.target.closest("[data-category]");if(!btn)return;
    activeCategory=btn.dataset.category;$$(".filter-chip").forEach(b=>b.classList.toggle("active",b===btn));filterResources();
  });

  // Privacy dialog
  const dialog=$("#privacyDialog");
  $("#privacyOpen").addEventListener("click",()=>dialog.showModal());
  $("#privacyClose").addEventListener("click",()=>dialog.close());
  $("#privacyOkay").addEventListener("click",()=>dialog.close());
  $("#deleteAllData").addEventListener("click",()=>{
    if(!confirm("確定刪除這個瀏覽器中儲存的所有日記、感謝紀錄及未來的信嗎？此操作無法復原。"))return;
    data={journals:[],gratitude:[],letters:[]};
    try{localStorage.removeItem(STORAGE_KEY);}
    catch(e){toast("無法存取瀏覽器儲存空間，請檢查瀏覽器設定。");return;}
    renderJournals();renderGratitude();renderLetters();resetJournalForm();dialog.close();toast("本機紀錄已刪除。");
  });

  // Initial render
  renderJournals();renderGratitude();renderLetters();
})();