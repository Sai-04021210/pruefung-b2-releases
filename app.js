// Shared engine of the DTB B2 practice apps. Each app has its own data.js (APP).
{
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const de=s=>`<span lang="de">${s}</span>`;
const KEY="dtb-app-"+APP.id;
const MT="https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Berufsbezsprachf-ESF-BAMF/BSK-Konzepte/b2-modelltest-bsk.pdf#page=";
const PLAYER=window.KLASSE||"https://claude.ai";

// ---------- state: ans[setId]["step:task"] = {v,ok,t,w} ----------
let S={pos:{set:APP.sets[0].id,step:APP.steps[0].id,i:0},ans:{}};
try{const o=window.MAC?MAC.state:JSON.parse(localStorage.getItem(KEY));if(o&&o.ans)S=o}catch(e){}
if(!APP.sets.some(x=>x.id==S.pos?.set))S.pos={set:APP.sets[0].id,step:APP.steps[0].id,i:0};
let db=null,syncT={};
const local=()=>{if(window.MAC)return MAC.save(S);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const set=()=>APP.sets.find(x=>x.id==S.pos.set);
const ans=(k,id=S.pos.set)=>(S.ans[id]||{})[k];
function put(k,v,ok,id=S.pos.set){
  const a=S.ans[id]??={};const old=a[k];
  a[k]={v,ok:ok??null,t:Date.now(),w:(old?.w||0)+(ok===false?1:0)};if(old?.d!=null)a[k].d=old.d;
  if(window.MAC)learn(id,k,ok);local();push(id)}
function drop(keys,id=S.pos.set){for(const k of keys){const o=ans(k,id);if(o)S.ans[id][k]={v:null,ok:null,t:Date.now(),w:o.w||0}}local();push(id)}
function push(id){if(!db)return;clearTimeout(syncT[id]);syncT[id]=setTimeout(()=>{db.doc("stand/"+id).set(id=="_tr"?{tr:JSON.stringify(S.tr),at:Date.now()}:{ans:JSON.stringify(S.ans[id]),at:Date.now()}).catch(()=>{})},1200)}
// ---------- Mac window: a plan for every day. A mistake comes back after 1, 3, 7 and 14 days ----------
const WAIT=[1,3,7,14];
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>window.HEUTE||iso(new Date());
const plus=(s,n)=>{const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return iso(d)};
const between=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
function learn(id,k,ok){if(k=="exam"||ok==null)return;const L=S.due??={},n=id+"|"+k,o=L[n],d=today();
  if(!ok)L[n]={s:0,f:plus(d,1),n:(o?.n||0)+1};
  else if(o&&o.f<=d){if(++o.s>=WAIT.length)delete L[n];else o.f=plus(d,WAIT[o.s])}}
const setDone=s=>APP.exam?ans("exam",s.id)?.got!=null&&ans("exam",s.id).v!=null:APP.steps.every(st=>tasks(st,s).every(t=>ans(t.key,s.id)?.v!=null));
const share=s=>{const a=ans("exam",s.id);if(a?.max)return a.got/a.max;const z=APP.steps.map(st=>stepScore(st,s));return z.reduce((x,y)=>x+y[0],0)/Math.max(1,z.reduce((x,y)=>x+y[1],0))};
const lastT=s=>Math.max(0,...Object.values(S.ans[s.id]||{}).map(a=>a.t||0));
function plan(){const d=today();if(S.day?.d!==d||!APP.sets.some(s=>s.id==S.day.set)){
    const open=APP.sets.find(s=>!setDone(s));
    // everything solved once: the weakest set comes back, the oldest one first
    const s=open||APP.sets.slice().sort((a,b)=>share(a)-share(b)||lastT(a)-lastT(b))[0];
    S.day={d,set:s.id,again:!open,at:Date.now()};local()}
  return S.day}
const dueList=()=>{const d=today(),out=[];for(const n in S.due||{}){if(S.due[n].f>d)continue;const [id,k]=n.split("|"),s=APP.sets.find(x=>x.id==id),st=APP.steps.find(x=>k.startsWith(x.id+":"));if(!s||!st)continue;const i=tasks(st,s).findIndex(t=>t.key==k);if(i>=0)out.push([s,st,i])}return out};
function todayView(){const p=plan(),s=APP.sets.find(x=>x.id==p.set),due=dueList(),left=between(today(),"2027-02-05");
  const late=k=>{const a=ans(k,s.id);return a&&a.v!=null&&(!p.again||a.t>p.at)};
  const rows=p.again?[]:APP.steps.map(st=>{const t=tasks(st,s);return[st.id,st.label,t.filter(x=>late(x.key)).length,t.length]});
  const open=rows.find(r=>r[2]<r[3]),ex_=APP.exam&&late("exam"),e=ans("exam",s.id);
  if(p.again&&!APP.exam)APP.steps.forEach(st=>{const t=tasks(st,s);rows.push([st.id,st.label,t.filter(x=>late(x.key)).length,t.length])});
  const go_=(id,l)=>`<button class="btn" data-today="${s.id}|${id}">${l}</button>`;const op=open||rows.find(r=>r[2]<r[3]);
  const all=!due.length&&!op&&(!APP.exam||ex_);
  return`<h2>Heute</h2><p>${left>0?`Noch ${left} ${left>1?"Tage":"Tag"} bis zur Prüfung am 5. Februar.`:left==0?"Die Prüfung ist heute. Viel Erfolg!":"Die Prüfung ist vorbei."}</p>${all?"<div class=\"fb\"><strong class=\"v\">Für heute fertig</strong><p>Morgen bekommst du das nächste Set.</p></div>":""}
  <h3>1 · Alte Fehler</h3>${due.length?`<p>${due.length} zum Wiederholen. Jeder kommt nach 1, 3, 7 und 14 Tagen wieder.</p><div class="opts">${due.slice(0,10).map(([a,b,i])=>`<button class="opt" data-redo="${a.id}|${b.id}|${i}"><span>${esc(a.name)} · ${esc(b.label)} · Nr. ${i+1}</span></button>`).join("")}</div>`:"<p>Heute gibt es nichts zu wiederholen.</p>"}
  <h3>2 · ${p.again?"Noch einmal dein schwächstes Set":"Neues Set"}: ${esc(s.name)}</h3>${rows.length?`<div class="tbl"><table>${rows.map(r=>`<tr><th>${esc(r[1])}</th><td>${r[2]} von ${r[3]}</td></tr>`).join("")}</table></div>`:"<p>Du kennst die Schritte. Geh direkt zur ganzen Aufgabe.</p>"}${op?`<div class="row">${go_(op[0],(rows.some(r=>r[2])?"Weiter: ":"Start: ")+esc(op[1]))}</div>`:""}
  ${APP.exam?`<h3>3 · Die ganze Aufgabe mit Prüfungszeit</h3>${ex_?`<p>${pts(e.got)} von ${pts(e.max)} Punkten heute oder in diesem Set.</p>`:""}<div class="row"><button class="btn ${ex_||op?"ghost":""}" data-today="${s.id}|exam">${ex_?"Ergebnis ansehen":"Zur ganzen Aufgabe"}</button></div>`:""}`}

async function sync(){
  try{db=await window.claude?.use?.("db")}catch(e){db=null}
  if(!db)return;
  let changed=false;
  await Promise.all(APP.sets.map(async s=>{try{
    const d=await db.doc("stand/"+s.id).get();const mine=S.ans[s.id]||{};let up=Object.keys(mine).length>0;
    if(d.exists){const far=JSON.parse(d.data().ans||"{}");up=false;
      for(const k in far)if(!mine[k]||far[k].t>mine[k].t){mine[k]=far[k];changed=true}
      for(const k in mine)if(!far[k]||mine[k].t>far[k].t)up=true;
      if(Object.keys(mine).length)S.ans[s.id]=mine}
    if(up)push(s.id)}catch(e){}}));
  try{const d=await db.doc("stand/_tr").get(),far=d.exists?JSON.parse(d.data().tr||"null"):null,was=JSON.stringify(S.tr??null);S.tr=TRAIN.merge(S.tr,far)??S.tr;const now=JSON.stringify(S.tr??null);if(now!=was)changed=true;if(S.tr&&now!=JSON.stringify(far))push("_tr")}catch(e){}
  // do not re-draw while the learner is typing or listening
  if(changed){local();if(!document.activeElement?.matches("textarea,input")&&!playing()&&!TRAIN.busy())render()}}

// ---------- audio ----------
const au=new Audio();au.preload="none";let onEnd=null;
const playing=()=>!au.paused&&!au.ended;
// The recordings of one set are in one file, a/<set>.json (name: MP3 as base64)
const group=s=>{const g=s.slice(2,-4).split("_")[0];return/^[cd]\d+$/.test(g)?g[0]:g};
const packs={},urls={};
const load=src=>{const g=group(src);return packs[g]??=fetch(`a/${g}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(o=>{for(const n in o)urls["a/"+n+".mp3"]=URL.createObjectURL(new Blob([Uint8Array.from(atob(o[n]),c=>c.charCodeAt(0))],{type:"audio/mpeg"}))}).catch(e=>{delete packs[g];throw e})};
const SILENT="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAgD4AAIA+AAABAAgAZGF0YQAAAAA=";
const unlock=()=>{au.dataset.s="";au.src=SILENT;au.play().catch(()=>{})}; // keeps the permission of the click while a file loads
let turn=0;
async function play(src,done=null,rate=1){
  const me=++turn;onEnd=null;
  try{
    if(/^blob:/.test(src))urls[src]=src; // what you just said yourself
    if(!urls[src]){unlock();await load(src)}
    if(me!=turn)return;
    onEnd=done;if(au.dataset.s!==src){au.dataset.s=src;au.src=urls[src]}else au.currentTime=0;
    au.defaultPlaybackRate=au.playbackRate=rate;await au.play()
  }catch(e){if(me==turn&&e.name!="AbortError"){onEnd=null;const m=$("#aerr");if(m)m.textContent="Das Audio ist nicht gestartet. Tippe noch einmal auf Abspielen.";return false}}}
function stop(){turn++;onEnd=null;au.pause()}
const fin=()=>{const f=onEnd;onEnd=null;if(f)f();btns()};
au.addEventListener("timeupdate",()=>{const p=$(`[data-prog="${au.dataset.s}"]`);if(p&&au.duration)p.value=au.currentTime/au.duration});
au.addEventListener("ended",fin);
const btns=()=>document.querySelectorAll("[data-play]").forEach(b=>b.textContent=playing()&&au.dataset.s===b.dataset.play?"Pause":b.dataset.label);
au.addEventListener("play",btns);au.addEventListener("pause",btns);
const player=(src,_from,_to,label="Abspielen")=>`<div class="play"><button class="btn" data-play="${esc(src)}" data-label="${esc(label)}">${esc(label)}</button><progress data-prog="${esc(src)}" max="1" value="0" aria-label="Stelle im Audio"></progress></div>`;

// ---------- small pieces ----------
const srcLine=t=>{const l=[];if(t.pg)l.push(...[].concat(t.pg).map(p=>`<a href="${MT}${p}">Modelltest S. ${p}</a>`));if(/Kurs \d|Kurstag \d|Day \d/.test(t.src||""))l.push(`<a href="${PLAYER}">Kurs-Audio</a>`);return t.src||l.length?`<p class="src">Quelle: ${esc(t.src||"")} ${l.join(" · ")}</p>`:""};
const verdict=(ok,html,t)=>`<div class="fb ${ok===null?"neutral":ok?"":"bad"}" role="status">${ok===null?"":`<strong class="v">${ok?"Richtig":"Noch nicht"}</strong>`}${html}${t?srcLine(t):""}</div>`;
const why=t=>(t.why?`<p>${de(esc(t.why))}</p>`:"")+(t.trap&&t.trap!="–"?`<p><b>Falle:</b> ${de(esc(t.trap))}</p>`:"");
const nl=s=>esc(s).replace(/\n\n/g,'<span class="par"></span>').replace(/\n/g,"<br>");
const markEv=(txt,ev)=>{let h=nl(txt);if(ev){const e=nl(ev);const i=h.indexOf(e);if(i>=0)h=h.slice(0,i)+"<mark>"+e+"</mark>"+h.slice(i+e.length)}return h};
const textBox=(x,ev,letter)=>`<div class="txt" lang="de"><h3>${letter?esc(x.k)+" · ":""}${esc(x.t)}</h3>${markEv(x.b,ev)}</div>`;
const shuffle=(a,seed)=>{a=a.slice();let s=[...String(seed)].reduce((x,c)=>(x*31+c.charCodeAt(0))>>>0,7);for(let i=a.length-1;i>0;i--){s=(s*1103515245+12345)>>>0;const j=(s>>>8)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>s.toLowerCase().replace(/ß/g,"ss").replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/[^a-z0-9]/g,"");
const wordsN=s=>(s.trim().match(/\S+/g)||[]).filter(w=>/[\p{L}\d]/u.test(w)).length;
const mm=s=>{const m=Math.floor(Math.abs(s)/60),r=Math.floor(Math.abs(s)%60);return(s<0?"+":"")+m+":"+String(r).padStart(2,"0")};

// ---------- task types: view(t,a) returns html; act handles clicks ----------
const T={
  pick:{ // one tap, instant feedback
    view(t,a){const d=a&&a.v!=null;const o=t.keep?t.o:shuffle(t.o,t.k);
      return`${t.top||""}${t.au?player(...t.au):""}<div class="q">${t.q}</div><div class="opts">${o.map(([k,l])=>`<button class="opt ${d?(k==t.a?"ok":k==a.v?"bad":""):""}" data-pick="${esc(k)}" ${d?"disabled":""}>${t.letters?`<b>${esc(k)}</b>`:""}<span>${l}</span></button>`).join("")}</div>${d?verdict(a.ok,why(t)+(t.more||""),t):""}${d?(t.after||t.ctx||""):(t.ctx||"")}`},
    pick(t,k){put(t.key,k,k==t.a)}},
  words:{ // tap the important words of a sentence
    sel:[],
    view(t,a){const d=a&&a.v!=null,keys=t.keys.map(norm);const ws=t.text.split(/\s+/);const sel=d?a.v:T.words.sel;
      return`${t.top||""}<p class="how">${esc(t.ask)}</p><div class="q" lang="de">${ws.map((w,i)=>{const k=keys.includes(norm(w)),s=sel.includes(i);return`<button class="w ${d?(s?(k?"ok":"bad"):k?"miss":""):s?"sel":""}" data-w="${i}" aria-pressed="${s}" ${d?"disabled":""}>${esc(w)}</button>`}).join(" ")}</div>${d?verdict(a.ok,`<p>Schlüsselwörter: <b lang="de">${esc(t.keys.join(" · "))}</b></p>${why(t)}`,t):`<div class="row"><button class="btn" data-act="wcheck">Prüfen</button></div>`}${d?t.after||"":""}`},
    act(t,x){if(x!="wcheck")return;const s=T.words.sel;if(!s.length)return;const keys=t.keys.map(norm),ws=t.text.split(/\s+/);const hit=new Set(s.map(i=>norm(ws[i])).filter(w=>keys.includes(w)));const extra=s.filter(i=>!keys.includes(norm(ws[i]))).length;
      put(t.key,s.slice(),hit.size>=Math.ceil(keys.length*.6)&&extra<=Math.max(2,keys.length));T.words.sel=[]}},
  sent:{ // tap the sentence that proves it. ok = [[textKey,index],…]; all=true: find every one
    sel:[],
    view(t,a){const d=a&&a.v!=null,sel=d?a.v:T.sent.sel;const okk=t.ok.map(x=>x.join("|"));
      return`${t.top||""}<div class="q">${t.q}</div><p class="how">${esc(t.ask)}</p>${d?verdict(a.ok,why(t)+(t.more||""),t):t.all?`<div class="row"><button class="btn" data-act="scheck">Prüfen</button></div>`:""}<div class="${d?"done":""}">${t.texts.map(x=>`<div class="txt" lang="de">${x.t?`<h3>${esc(x.t)}</h3>`:""}${x.s.map((s,i)=>{const id=x.k+"|"+i,k=okk.includes(id),y=sel.includes(id);return`${s.p&&i?'<span class="par"></span>':""}<span class="s ${d?(y?(k?"ok":"bad"):k&&(t.all||!a.ok)?"miss":""):y?"sel":""}" role="button" tabindex="${d?-1:0}" data-s="${esc(id)}">${esc(s.x)}</span> `}).join("")}</div>`).join("")}</div>`},
    tap(t,id){const okk=t.ok.map(x=>x.join("|"));if(!t.all)return put(t.key,[id],okk.includes(id));const s=T.sent.sel,i=s.indexOf(id);i<0?s.push(id):s.splice(i,1)},
    act(t,x){if(x!="scheck")return;const s=T.sent.sel;if(!s.length)return;const okk=t.ok.map(y=>y.join("|"));put(t.key,s.slice(),okk.every(y=>s.includes(y))&&s.length<=okk.length+1);T.sent.sel=[]}},
  short:{ // shortlist of at most 3
    sel:[],
    view(t,a){const d=a&&a.v!=null,sel=d?a.v:T.short.sel;return`<div class="q">${t.q}</div><p class="how">Tippe auf höchstens 3 Titel, die passen könnten. Lies die Texte noch nicht.</p><div class="opts">${t.o.map(([k,l])=>`<button class="opt ${d?(k==t.a?"ok":sel.includes(k)?"sel":""):sel.includes(k)?"sel":""}" data-sh="${k}" ${d?"disabled":""}><b>${k}</b><span lang="de">${esc(l)}</span></button>`).join("")}</div>${d?verdict(a.ok,`<p>Der richtige Text ist <b>${t.a}</b>.${a.ok?" Er steht auf deiner Liste, also musst du jetzt nur noch "+(sel.length>1?sel.length+" Texte":"einen Text")+" lesen.":" Der Titel sagt es nicht klar. Lies in der Prüfung den ersten Satz von den Texten, die übrig sind."}</p>`):`<div class="row"><button class="btn" data-act="shcheck">Prüfen</button></div>`}`},
    act(t,x){if(x!="shcheck"||!T.short.sel.length)return;put(t.key,T.short.sel.slice(),T.short.sel.includes(t.a));T.short.sel=[]}},
  gap:{ // typed words. text with {word}
    view(t,a){const d=a&&a.v!=null;let n=0;const h=esc(t.text).replace(/\{([^}]+)\}/g,(_,w)=>{const i=n++,v=d?a.v[i]||"":"",g=norm(v)==norm(w);return`<input class="gapin ${d?(g?"ok":"bad"):""}" data-gap="${esc(w)}" value="${esc(v)}" ${d?"readonly":""} aria-label="Lücke ${i+1}" autocapitalize="off" autocomplete="off" spellcheck="false" style="width:${Math.max(4,Math.min(16,w.length+2))}em">${d&&!g?`<b class="ok-t">${w}</b>`:""}`});
      return`${t.top||""}${t.q?`<div class="q">${t.q}</div>`:""}${t.au?player(...t.au):""}<div class="txt pre" lang="de">${h}</div>${d?verdict(a.ok,t.more||why(t)||"<p>"+(a.ok?"Alle Wörter sind richtig.":"Die richtigen Wörter stehen neben deinen Lücken.")+"</p>",t):`<div class="row"><button class="btn" data-act="gcheck">Prüfen</button></div>`}`},
    act(t,x){if(x!="gcheck")return;const g=[...document.querySelectorAll("[data-gap]")];if(!g.some(i=>i.value.trim()))return;put(t.key,g.map(i=>i.value),g.every(i=>norm(i.value)==norm(i.dataset.gap)))}},
  order:{ // tap the lines in the right order
    seq:[],
    view(t,a){const d=a&&a.v!=null,seq=d?a.v:T.order.seq;const left=shuffle(t.lines.map((_,i)=>i),t.k).filter(i=>!seq.includes(i));
      return`<div class="q">${t.q}</div><ol>${seq.map((i,p)=>`<li lang="de" ${d&&i!=p?'style="color:var(--bad)"':""}>${esc(t.lines[i])}</li>`).join("")}</ol>${d?verdict(a.ok,a.ok?"<p>Das ist die Reihenfolge vom ganzen Text.</p>":`<p>Die richtige Reihenfolge:</p><ol lang="de">${t.lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ol>`,t):`<div class="opts">${left.map(i=>`<button class="opt" data-ord="${i}"><span lang="de">${esc(t.lines[i])}</span></button>`).join("")}</div>${seq.length?'<div class="row"><button class="btn ghost" data-act="undo">Zurück</button></div>':""}`}`},
    act(t,x){if(x=="undo")T.order.seq.pop()},
    tap(t,i){T.order.seq.push(i);if(T.order.seq.length==t.lines.length){const s=T.order.seq;put(t.key,s,s.every((x,p)=>x==p));T.order.seq=[]}}},
  open:{ // speak or write freely, then compare with the model and judge yourself
    view(t,a){const d=a&&a.v!=null,dr=draft[t.key]??a?.d??a?.v?.x??"";const shown=d||T.open.show==t.key;
      return`${t.top||""}<div class="q">${t.q}</div>${t.au?player(...t.au):""}${t.talk?talkBox(t):""}${t.area?`<textarea lang="de" data-draft="${esc(t.key)}" aria-label="Deine Antwort" placeholder="${esc(t.area)}">${esc(dr)}</textarea>`:""}${shown?`${verdict(null,`<p><b>${esc(t.mlabel||"Musterantwort")}</b></p>${t.model}${t.mau?player(...t.mau):""}`,t)}<p>${esc(t.judge||"Hast du das Gleiche in ganzen Sätzen gesagt?")}</p><div class="row"><button class="btn ${a?.ok===true?"":"ghost"}" data-act="jy">Ja, das war gut</button><button class="btn ${a?.ok===false?"":"ghost"}" data-act="jn">Noch nicht, später wiederholen</button></div>`:`<div class="row"><button class="btn" data-act="show">Muster zeigen</button></div>`}`},
    act(t,x){const x0=draft[t.key]??ans(t.key)?.d??ans(t.key)?.v?.x??"";if(x=="show"){T.open.show=t.key}else if(x=="jy"||x=="jn"){put(t.key,{x:x0},x=="jy")}}},
  write:{view:writeView,act:writeAct},
  live:{view:liveView,act:liveAct}
};

// ---------- drafts ----------
const draft={};let draftT;
const keepDraft=(k,id)=>{draftT=0;const o=ans(k,id);const a=S.ans[id]??={};a[k]={...(o||{}),v:o?.v??null,d:draft[k],ok:o?.ok??null,t:Date.now(),w:o?.w||0};local();push(id)};
// a draft belongs to one set: save what is still waiting before another set or step opens
const leaveDrafts=()=>{if(draftT){clearTimeout(draftT);keepDraft(draftK,S.pos.set)}for(const k in draft)delete draft[k]};let draftK;
document.addEventListener("input",e=>{const k=e.target.dataset?.draft;if(k){if(draftT&&draftK!=k)keepDraft(draftK,S.pos.set);draft[k]=e.target.value;draftK=k;clearTimeout(draftT);const id=S.pos.set;draftT=setTimeout(()=>keepDraft(k,id),600);const c=$("#wc");if(c)c.textContent=wordsN(e.target.value)+" Wörter"}
  const f=e.target.dataset?.form;if(f)form[f]=e.target.value});
const saved=k=>draft[k]??ans(k)?.d??"";

// ---------- timer ----------
let clock=null;
function startClock(sec,done){clearInterval(clock?.h);clock={end:Date.now()+sec*1000,done,h:setInterval(tick,250)};tick()}
function tick(){const c=$("#clock");if(!clock)return;const l=(clock.end-Date.now())/1000;if(c){c.textContent=mm(l<0?Math.floor(l):Math.ceil(l));c.classList.toggle("low",l<60)}if(l<=0&&clock.done){const d=clock.done;clock.done=null;d()}}
function endClock(){clearInterval(clock?.h);clock=null}

// ---------- talk timer + recording ----------
let rec=null,recUrl=null,micState="";
const talkBox=t=>`<div class="row"><button class="btn ghost" data-act="talk">${clock?"Stopp":`Uhr starten: ${t.talk>=60?t.talk/60+" Min.":t.talk+" Sek."}`}</button><span class="clock" id="clock"></span>${micState!="no"?`<button class="btn ghost" data-act="rec">${rec?"Aufnahme stoppen":"Mich aufnehmen"}</button>`:""}</div>${micState=="no"?`<p class="src">Aufnehmen geht hier nicht. ${window.MAC?"Erlaube das Mikrofon für diese App in den Einstellungen von deinem Gerät.":"Im Browser geht es, wenn du das Mikrofon erlaubst."}</p>`:""}${recUrl?`<audio controls src="${recUrl}"></audio>`:""}`;
const openMic=async()=>{let m=null;try{m=await window.claude?.use?.("microphone")}catch(e){}return m?.getUserMedia?m.getUserMedia({audio:true}):navigator.mediaDevices.getUserMedia({audio:true})};
async function record(){
  if(rec){rec.stop();return}
  try{const st=await openMic();
    const ch=[];const r=new MediaRecorder(st);r.ondataavailable=e=>ch.push(e.data);
    r.onstop=()=>{st.getTracks().forEach(x=>x.stop());rec=null;if(recUrl)URL.revokeObjectURL(recUrl);recUrl=URL.createObjectURL(new Blob(ch,{type:r.mimeType}));render()};
    r.start();rec=r}catch(e){micState="no"}
  render()}

// ---------- Claude ----------
let sample,ai={};const AIKEY=()=>S.pos.set+"/"+S.pos.step;
async function ask(prompt){if(sample===undefined)try{sample=await window.claude?.use?.("sample")}catch(e){sample=null}
  if(!sample)throw Error("none");const r=await sample(prompt);return String(r?.text??r)}
const aiErr=e=>e.message=="none"||/not_granted/.test(e?.code||e?.message||"")?window.MAC?(e.info||"Claude ist hier nicht da."):"Claude ist auf dieser Seite gerade nicht da.":"Das hat nicht geklappt. Bitte versuch es gleich noch einmal.";

// ---------- writing ----------
function writeView(t,a){const x=saved(t.key),st=ai[AIKEY()]||{};
  const chk=st.checked?t.frame.map(f=>[f,norm(x).includes(norm(f))]):null;const n=wordsN(x);
  return`<div class="q">${t.q}</div>${t.ctx||""}<div class="row"><button class="btn ghost" data-act="wclock">${clock?"Uhr stoppen":`${t.min} Min. starten`}</button><span class="clock" id="clock"></span><span id="wc" class="src">${n} Wörter</span></div>
  <textarea lang="de" style="min-height:340px" data-draft="${esc(t.key)}" aria-label="Dein Text" placeholder="${esc(t.ph)}">${esc(x)}</textarea>
  <div class="row"><button class="btn" data-act="frame">Rahmen prüfen</button><button class="btn ghost" data-act="ai" ${st.busy?"disabled":""}>${st.busy?"Claude liest …":"Mit Claude korrigieren"}</button><button class="btn ghost" data-act="model">${st.model?"Muster ausblenden":"Muster zeigen"}</button></div>
  ${chk?verdict(chk.every(c=>c[1]),`<p>${chk.filter(c=>c[1]).length} von ${chk.length} festen Sätzen sind da. ${n} Wörter.</p>${t.rules(x,n).map(r=>`<p>${esc(r)}</p>`).join("")}${chk.some(c=>!c[1])?`<p>Fehlt oder ist anders:</p><ul lang="de">${chk.filter(c=>!c[1]).map(c=>`<li>${esc(c[0])}</li>`).join("")}</ul>`:""}`,{src:t.fsrc}):""}
  ${st.err?`<div class="fb bad">${esc(st.err)}</div>`:""}${st.out?`<div class="fb neutral"><strong class="v">Korrektur von Claude (KI, die Punkte sind nur geschätzt)</strong><div class="pre">${esc(st.out)}</div></div>`:""}
  ${st.model?`<div class="txt pre" lang="de">${esc(t.model)}</div><p class="src">Muster: unser eigener Text, nicht von einer Lehrkraft geprüft.</p>`:""}`}
async function writeAct(t,x){const k=AIKEY(),st=ai[k]??={};const txt=saved(t.key);
  if(x=="wclock"){clock?endClock():startClock(t.min*60)}
  if(x=="model")st.model=!st.model;
  if(x=="frame"){if(!txt.trim())return;st.checked=true;const ok=t.frame.every(f=>norm(txt).includes(norm(f)));put(t.key,"x",ok);S.ans[S.pos.set][t.key].d=txt;local()}
  if(x=="ai"){if(wordsN(txt)<15){st.err="Schreib zuerst ein paar Sätze.";return render()}st.busy=true;st.err="";render();try{st.out=await ask(t.prompt(txt))}catch(e){st.err=aiErr(e)}st.busy=false;if(AIKEY()==k)render()}}

// ---------- live partner ----------
function liveView(t){const st=ai[AIKEY()]??={log:[["p",t.first]]};
  return`<div class="q">${t.q}</div>${t.ctx||""}${st.log.map(m=>`<div class="say" lang="de"><b>${m[0]=="p"?"Partner":"Du"}</b>${esc(m[1])}</div>`).join("")}
  ${st.out?`<div class="fb neutral"><strong class="v">Rückmeldung von Claude (KI)</strong><div class="pre">${esc(st.out)}</div></div>`:`<textarea lang="de" data-form="live" aria-label="Deine Antwort" placeholder="Schreib, oder tippe auf das Mikrofon auf deiner Tastatur und sprich">${esc(form.live||"")}</textarea>
  <div class="row"><button class="btn" data-act="lsend" ${st.busy?"disabled":""}>${st.busy?"Dein Partner denkt nach …":"Senden"}</button>${st.log.length>=4?"<button class=\"btn ghost\" data-act=\"lend\">Beenden und Rückmeldung holen</button>":""}</div>`}
  ${st.err?`<div class="fb bad">${esc(st.err)}</div>`:""}${st.log.length>1?"<button class=\"btn ghost\" data-act=\"lnew\">Noch einmal von vorn</button>":""}`}
async function liveAct(t,x){const k=AIKEY(),st=ai[k];if(x=="lnew"){ai[k]={log:[[ "p",t.first]]};return render()}
  if(st.busy)return;const v=(form.live||"").trim();if(x=="lsend"&&!v)return;
  if(x=="lsend"){st.log.push(["u",v]);form.live=""}
  st.busy=true;st.err="";render();const conv=st.log.map(m=>(m[0]=="p"?"Partner: ":"Lernender: ")+m[1]).join("\n");
  try{const r=await ask(x=="lend"?t.fb(conv):t.prompt(conv));x=="lend"?(st.out=r,put(t.key,"x",true)):st.log.push(["p",r.replace(/^Partner:\s*/,"")])}catch(e){st.err=aiErr(e);if(x=="lsend"){st.log.pop();form.live=v}}
  st.busy=false;if(AIKEY()==k)render()}

// ---------- exam mode ----------
let form={},ex=null; // ex={phase,i,ans}
const pts=n=>String(Math.round(n*10)/10);
function examView(){const s=set(),e=APP.exam(s),a=ans("exam"),done=a&&a.v!=null&&!ex;
  if(!ex&&!done)return`<h2>Ganze Aufgabe</h2><p>${esc(e.intro)}</p><div class="row"><button class="btn" data-act="xstart">Starten</button></div>`;
  const V=done?a.v:ex.ans;let got=0;e.items.forEach(i=>{if(V[i.key]==i.a)got+=i.pts});
  const max=e.items.reduce((x,i)=>x+i.pts,0);
  const it=i=>`<div class="item"><div class="q">${i.q}</div>${i.pill?`<div class="pills">${i.o.map(([k,l])=>`<button class="pill ${l.length>1?"wide":""} ${done?(k==i.a?"ok":k==V[i.key]?"bad":""):k==V[i.key]?"sel":""}" data-x="${i.key}" data-v="${k}" ${done?"disabled":""}>${esc(l)}</button>`).join("")}</div>`:`<div class="opts">${i.o.map(([k,l])=>`<button class="opt ${done?(k==i.a?"ok":k==V[i.key]?"bad":""):k==V[i.key]?"sel":""}" data-x="${i.key}" data-v="${k}" ${done?"disabled":""}><b>${k}</b><span lang="de">${esc(l)}</span></button>`).join("")}</div>`}${done?verdict(V[i.key]==i.a,why(i),i):""}</div>`;
  const au_=e.audio&&!done?`<p id="xstat" role="status">${esc(ex.msg||"")}</p>${ex.wait?"<button class=\"btn ghost\" data-act=\"xskip\">Pause überspringen</button>":""}`:"";
  return`<div class="sticky">${done?`<span class="score">${pts(got)} / ${pts(max)} Punkte</span><button class="btn ghost" data-act="xagain">Noch einmal</button>`:`<span>${e.audio?"Das Audio läuft einmal":"Restzeit"}</span><span class="clock" id="clock"></span>`}</div>
  ${done?`<p>Bestanden ist dieser Teil ab 60 %: ${pts(max*.6)} Punkte.</p>`:""}${au_}
  ${e.layout?e.layout(it,done):`${e.items.map(it).join("")}`}
  ${done?(e.after||""):`<div class="row"><button class="btn" data-act="xend">Fertig, prüfen</button></div>`}
  ${e.texts&&!e.layout?e.texts(done):""}`}
function examAct(x){const s=set(),e=APP.exam(s);
  if(x=="xstart"||x=="xagain"){ex={ans:{},i:0};stop();if(e.audio)seq(e);else{startClock(e.min*60)}render();scrollTo(0,0)}
  if(x=="xend"){const V=ex.ans;ex=null;endClock();clearInterval(waitT);stop();const all=e.items.every(i=>V[i.key]==i.a);put("exam",V,all);const a=S.ans[s.id].exam;a.got=e.items.reduce((n,i)=>n+(V[i.key]==i.a?i.pts:0),0);a.max=e.items.reduce((n,i)=>n+i.pts,0);local();push(s.id);render();scrollTo(0,0)}
  if(x=="xskip"&&ex){ex.left=0}}
let waitT;
function seq(e,i=0){const me=ex;const next=()=>{if(ex!==me)return;ex.i=i;if(i>=e.audio.length){ex.msg="Das Audio ist zu Ende. Prüfe deine Antworten.";ex.wait=false;return render()}
    const p=e.audio[i];ex.left=p.wait;ex.wait=true;
    const show=()=>{const el=$("#xstat");const m=`${p.name}: ${p.waitText} ${Math.ceil(ex.left)} s`;ex.msg=m;if(el)el.textContent=m};
    show();render();clearInterval(waitT);waitT=setInterval(()=>{if(ex!==me)return clearInterval(waitT);ex.left-=.25;if(ex.left<=0){clearInterval(waitT);ex.wait=false;ex.msg=p.name+" läuft …";render();play(p.src,()=>{i++;next()})}else show()},250)};
  unlock();e.audio.forEach(p=>load(p.src).catch(()=>{}));next()}

// ---------- frame of the page ----------
const tasks=(stp,s)=>stp.tasks(s).map((t,i)=>({...t,k:s.id+stp.id+i,key:stp.id+":"+(t.id??i)}));
const step=()=>APP.steps.find(x=>x.id==S.pos.step)||APP.steps[0];
const VIEWS=[["train","Üben"],...(window.MAC?[["today","Heute"]]:[]),...(APP.exam?[["exam","Ganze Aufgabe"]]:[]),["miss","Meine Fehler"],["cheat","Spickzettel"]];
function stepScore(st,s){const ts=tasks(st,s);return[ts.filter(t=>ans(t.key,s.id)?.ok===true).length,ts.length]}
function mistakes(){const out=[];for(const s of APP.sets)for(const st of APP.steps)for(const [i,t] of tasks(st,s).entries()){const a=ans(t.key,s.id);if(a&&a.v!=null&&a.ok===false)out.push([s,st,i,t])}return out}
function render(){
  const s=set(),st=step(),v=S.pos.step,m_=$("main"),inSets=!["train","miss","cheat"].includes(v),mis=mistakes().length;if(inSets)S.pos.last=v;
  const top=`<nav class="top" aria-label="Bereiche der App">${[["train","Üben"],["sets","Prüfungssets"],["miss","Fehler"],["cheat","Spickzettel"]].map(([k,l])=>`<button data-step="${k}" aria-current="${k==v||k=="sets"&&inSets}">${l}${k=="miss"&&mis?` <small>${mis}</small>`:""}</button>`).join("")}</nav>`;
  m_.classList.toggle("train",v=="train");if(v=="train"){m_.innerHTML=top+'<div id="tr"></div><p id="aerr" class="src" role="status"></p>';return TRAIN.show($("#tr"))}
  const ts=VIEWS.some(x=>x[0]==v)?null:tasks(st,s);if(ts&&S.pos.i>=ts.length)S.pos.i=0;
  const ea=ans("exam");
  let h=top+`<h1>${esc(APP.title)}</h1><p class="sub">${esc(APP.sub)}</p>`;
  if(inSets)h+=`<div class="bar"><select id="set" aria-label="Übungsset">${APP.sets.map(x=>{const n=APP.steps.reduce((a,y)=>{const z=stepScore(y,x);return[a[0]+z[0],a[1]+z[1]]},[0,0]);return`<option value="${x.id}" ${x.id==s.id?"selected":""}>${esc(x.name)} · ${n[0]}/${n[1]}</option>`}).join("")}</select></div>
  <nav class="steps" aria-label="Schritte">${window.MAC?`<button data-step="today" aria-current="${v=="today"}">Heute</button>`:""}${APP.steps.map((x,i)=>{const z=stepScore(x,s);return`<button data-step="${x.id}" aria-current="${v==x.id}">${i+1} · ${esc(x.label)} <small>${z[0]}/${z[1]}</small></button>`}).join("")}${VIEWS.filter(x=>x[0]=="exam").map(([k,l])=>`<button data-step="${k}" aria-current="${v==k}">${l}${ea?.got!=null&&ea.v?` <small>${pts(ea.got)}/${pts(ea.max)}</small>`:""}</button>`).join("")}</nav>`;
  h+='<section class="sheet">';
  if(v=="today")h+=todayView();
  else if(v=="cheat")h+=cheat();
  else if(v=="miss"){const m=mistakes();h+=`<h2>Meine Fehler</h2>${m.length?`<p>Diese sind noch offen, in allen Sets. Tippe auf einen und mach ihn noch einmal.</p><div class="opts">${m.slice(0,60).map(([a,b,i])=>`<button class="opt" data-redo="${a.id}|${b.id}|${i}"><span>${esc(a.name)} · ${esc(b.label)} · Nr. ${i+1}</span></button>`).join("")}</div>`:"<p>Nichts offen. Wenn du in einem Schritt einen Fehler machst, findest du ihn hier und kannst ihn wiederholen.</p>"}`}
  else if(v=="exam")h+=examView();
  else{const t=ts[S.pos.i],a=ans(t.key);h+=`<h2>${esc(st.title||st.label)}</h2><p class="how">${esc(st.how)}</p>${s.note?`<p class="src">${esc(s.note)}</p>`:""}
    ${ts.length>1?`<div class="dots">${ts.map((x,i)=>{const y=ans(x.key);return`<button data-i="${i}" class="${y&&y.v!=null?(y.ok===true?"ok":y.ok===false?"bad":""):""}" aria-current="${i==S.pos.i}" aria-label="Frage ${i+1}"><span>${x.n||i+1}</span></button>`}).join("")}</div>`:""}
    <div id="task">${T[t.type].view(t,a)}</div><div class="row">${a&&a.v!=null&&!["open","write","live"].includes(t.type)?'<button class="btn ghost" data-act="again">Noch einmal</button>':""}${S.pos.i<ts.length-1?'<button class="btn" data-act="next">Weiter</button>':nextStep()?`<button class="btn" data-step="${nextStep()[0]}">Weiter: ${esc(nextStep()[1])}</button>`:""}</div>`}
  h+='<p id="aerr" class="src" role="status"></p></section>';
  // keep the cursor when the page is drawn again while the learner is typing
  const f=document.activeElement,fk=f?.dataset?.draft,pos=fk&&[f.selectionStart,f.selectionEnd];
  $("main").innerHTML=h;if(fk){const n=[...document.querySelectorAll("[data-draft]")].find(x=>x.dataset.draft===fk);if(n&&!n.readOnly){n.focus({preventScroll:true});try{n.setSelectionRange(...pos)}catch(e){}}}
  tick();btns();document.querySelectorAll("[data-play]").forEach(b=>load(b.dataset.play).catch(()=>{}))}
const nextStep=()=>{const l=[...APP.steps.map(x=>[x.id,x.label]),...VIEWS.filter(x=>x[0]=="exam")];const i=l.findIndex(x=>x[0]==S.pos.step);return l[i+1]};
function cheat(){const c=APP.cheat;return`<h2>Spickzettel</h2><div class="tbl"><table>${c.facts.map(f=>`<tr><th>${esc(f[0])}</th><td>${f[1]}</td></tr>`).join("")}</table></div><h3>So geht es</h3><ol>${c.method.map(x=>`<li>${x}</li>`).join("")}</ol>${c.traps?`<h3>Typische Fallen</h3><ul>${c.traps.map(x=>`<li>${x}</li>`).join("")}</ul>`:""}${c.extra||""}${(c.clips||[]).map(k=>`<h3>Dein Lehrer im Kurs</h3><p class="src">${esc(k[1])} · <a href="${PLAYER}">Kurs-Audio</a></p><audio controls preload="none" src="${k[0]}"></audio><p lang="de">${esc(k[2])}</p>`).join("")}<h3>Quellen</h3><ul>${c.src.map(x=>`<li>${x}</li>`).join("")}</ul>`}
function reset(){leaveDrafts();T.words.sel=[];T.sent.sel=[];T.short.sel=[];T.order.seq=[];T.open.show=null;endClock();clearInterval(waitT);ex=null;stop();if(rec)rec.stop();if(recUrl){URL.revokeObjectURL(recUrl);recUrl=null}form={}}
const go=p=>{reset();Object.assign(S.pos,p);local();render()};
const cur=()=>{const s=set();return tasks(step(),s)[S.pos.i]};
const keepScroll=f=>{const y=scrollY;f();scrollTo(0,y)};
document.addEventListener("click",e=>{
  const b=e.target.closest("button,[data-s]");if(!b||!b.closest("main"))return;let d=b.dataset;
  if(d.step=="sets")d={step:S.pos.last&&(VIEWS.some(x=>x[0]==S.pos.last)||APP.steps.some(x=>x.id==S.pos.last))?S.pos.last:window.MAC?"today":APP.steps[0].id};
  if(d.step){go({step:d.step,i:0});scrollTo(0,0);$(".steps [aria-current=true]")?.scrollIntoView({block:"nearest"});return}
  if(d.today){const[a,c]=d.today.split("|");const st_=APP.steps.find(x=>x.id==c),x=APP.sets.find(x=>x.id==a);go({set:a,step:c,i:st_?Math.max(0,tasks(st_,x).findIndex(t=>ans(t.key,a)?.v==null)):0});if(c=="exam"&&S.day?.again&&ans("exam",a)?.t<=S.day.at){drop(["exam"],a);render()}scrollTo(0,0);return}
  if(d.i!=null)return go({i:+d.i});
  if(d.redo){const[a,c,i]=d.redo.split("|");go({set:a,step:c,i:+i});const t=cur();if(!["open","write","live"].includes(t.type))drop([t.key]);render();scrollTo(0,0);return}
  if(d.play!=null){const same=au.dataset.s===d.play;if(same&&playing())return au.pause();if(same&&au.currentTime>0&&!au.ended)return void au.play();return void play(d.play)}
  if(d.x){ex.ans[d.x]=d.v;b.parentElement.querySelectorAll("[data-v]").forEach(x=>x.classList.toggle("sel",x===b));return}
  if(d.act?.[0]=="x")return examAct(d.act);
  if(d.pick==null&&d.w==null&&d.s==null&&d.sh==null&&d.ord==null&&!d.act)return;
  const t=cur(),a=ans(t.key);
  if(d.act=="next"){go({i:S.pos.i+1});const y=$(".dots");if(y&&y.getBoundingClientRect().top<0)y.scrollIntoView();return}
  if(d.act=="again"){drop([t.key]);reset();return render()}
  if(d.act=="rec")return record();
  if(d.act=="talk"){clock?endClock():startClock(t.talk);return keepScroll(render)}
  keepScroll(()=>{
    if(d.pick!=null){if(!(a&&a.v!=null))T.pick.pick(t,d.pick)}
    else if(d.w!=null){const i=+d.w,s=T.words.sel,j=s.indexOf(i);j<0?s.push(i):s.splice(j,1)}
    else if(d.s!=null){if(!(a&&a.v!=null))T.sent.tap(t,d.s)}
    else if(d.sh!=null){const s=T.short.sel,j=s.indexOf(d.sh);j>=0?s.splice(j,1):s.length<3&&s.push(d.sh)}
    else if(d.ord!=null)T.order.tap(t,+d.ord);
    else if(d.act)T[t.type].act?.(t,d.act);
    render()});
  const f=$(".fb");if(f&&d.pick==null&&f.getBoundingClientRect().top<0)f.scrollIntoView({block:"center"})});
document.addEventListener("keydown",e=>{const s=e.target.closest?.("[data-s]");if(s&&(e.key=="Enter"||e.key==" ")){e.preventDefault();s.click()}if(e.key=="Enter"&&e.target.matches?.(".gapin"))$("[data-act=gcheck]")?.click()});
document.addEventListener("change",e=>{if(e.target.id=="set")go({set:e.target.value,i:0});
  const c=e.target.dataset?.tick;if(c!=null&&APP.tick)APP.tick(c,e.target.checked,{ans,put,render})});
// helpers for data.js
window.UI={esc,de,nl,textBox,player,norm,wordsN,saved,shuffle};
const nextSet=()=>APP.sets.find(s=>!setDone(s))||APP.sets.slice().sort((a,b)=>share(a)-share(b)||lastT(a)-lastT(b))[0];
const examTile=()=>{const s=nextSet(),done=APP.sets.filter(setDone),got=done.map(x=>ans("exam",x.id)).filter(a=>a?.max),n=got.length?Math.round(got.reduce((x,a)=>x+a.got/a.max,0)/got.length*100):0;
  return{title:APP.exam?"Prüfungstest":"Prüfungssets",note:s.name.replace(/ · .*/,"")+(got.length?`, bis jetzt ${n} %`:" mit Prüfungszeit").replace(APP.exam?"":" mit Prüfungszeit",""),go(){go({set:s.id,step:APP.exam?"exam":APP.steps[0].id,i:0});scrollTo(0,0)}}};
TRAIN.init({state:()=>S,save(now){local();if(now&&window.MAC)MAC.flush?.();push("_tr")},today,plus,between,play,stop,load,playing,examTile,ask,aiErr,mic:openMic});
S.pos.step="train";
if(window.MAC){MAC.ready({state:()=>S,play,stop,render,due:dueList,plan,go,load,au,has:s=>s in urls,laeuft:()=>ex&&{ans:ex.ans,i:ex.i,rest:clock?Math.round((clock.end-Date.now())/1000):null},laufe(o){const e=APP.exam(set());ex={ans:o.ans||{},i:o.i||0};if(e.audio)seq(e,ex.i);else startClock(Math.max(0,o.rest??e.min*60));render()}})}
render();sync();
}
