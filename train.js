// Shared training of the DTB B2 practice apps: rounds of about 3 minutes, cards that come back after 1, 2, 5, 9 and 14 days, 60 seconds against your own record.
// Each app brings its own game and picture (welt.js) and its own cards (karten.js). Loaded before app.js.
window.TRAIN=(()=>{
"use strict";
const NEW=4,DUE=8,FIRM=3,WAIT=[1,2,5,9,14],LAST=12,LATER=3,EXAM="2027-02-05"; // new and old cards in a round; "firm" = right on 3 days; days until a card comes back; last days = everything once more
const PT=10,RUN=5,SURE=3,RETRY=3,GOLD=.9,SILVER=.75,BEST=8,GOAL=6;           // points: right, extra for a run, "I'm sure", right after a mistake; medals; cards needed for a best round
let A=null,host=null,W=null,LIST=[],BY={},playing=false,cur=null,gen=0;       // A = what app.js gives us, W = the game of this app
const $=(s,r=host)=>r.querySelector(s),$$=(s,r=host)=>[...r.querySelectorAll(s)];

// ---------- small tools, also for the games ----------
const add=(e,...x)=>{for(const y of x.flat(9))if(y!=null&&y!==false&&y!=="")e.append(y);return e};
const el=(t,c,...x)=>{const e=document.createElement(t);if(c)e.className=c;return add(e,...x)};
const de=(t,c,...x)=>{const e=el(t,c,...x);e.lang="de";return e};
const raw=(t,c,h)=>{const e=el(t,c);e.innerHTML=h;return e};
const btn=(c,t,f)=>{const b=el("button",c,t);b.type="button";b.addEventListener("click",f);return b};
const MZ={step:["Schritt","Schritte"],day:["Tag","Tage"],round:["Runde","Runden"],card:["Karte","Karten"],mistake:["Fehler","Fehler"]},many=(n,a)=>n+" "+MZ[a][n==1?0:1];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const one=a=>a[Math.floor(Math.random()*a.length)];
const rng=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h^=h>>>13;return(h>>>0)/4294967296}};
const norm=s=>String(s).toLowerCase().replace(/ß/g,"ss").replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/[^a-z0-9]/g,"");
const buzz=p=>{try{navigator.vibrate?.(p)}catch(e){}};

// ---------- progress ----------
const T=()=>{const s=A.state();return s.tr??={b:{},r:{},med:[0,0,0],sure:[0,0]}};
const lv=id=>T().b[id]?.s??-1;
const today=()=>A.today();
// One answer. A card climbs at most one step a day, so "firm" really means three different days.
function note(id,ok){const B=T().b,o=B[id]??={s:0,f:today(),r:0,w:0},was=o.s,d=today();
  if(ok){o.r++;if(o.d!==d||!o.s)o.s=Math.min(WAIT.length,o.s+1)}else{o.w++;o.s=Math.max(0,o.s-1)}
  if(!ok)o.f=A.plus(d,1);else if(o.d!==d||!was)o.f=when(WAIT[o.s-1]);else if(o.f<=d)o.f=A.plus(d,1);
  o.d=d;delete o.j;A.save();return o.s-was}
// The next date. What would come after the exam comes once more in the last days before it, on the emptiest of them.
function when(n){const f=A.plus(today(),n),from=A.plus(EXAM,-LAST),end=A.plus(EXAM,-2);if(f<=end||today()>=from)return f;
  const full={};for(const k in T().b)full[T().b[k].f]=(full[T().b[k].f]||0)+1;let best=end;for(let d=end;d>=from;d=A.plus(d,-1))if((full[d]||0)<(full[best]||0))best=d;return best}
const known=()=>LIST.filter(b=>lv(b.id)>=0),fresh=()=>LIST.filter(b=>lv(b.id)<0);
const due=()=>known().filter(b=>T().b[b.id].f<=today()).sort((a,b)=>!!T().b[b.id].j-!!T().b[a.id].j||lv(a.id)-lv(b.id));
const steps=()=>LIST.reduce((n,b)=>n+Math.max(0,Math.min(FIRM,lv(b.id))),0);
function planAt(){const from=Object.keys(T().r).sort()[0]||today(),n=A.between(from,A.plus(EXAM,-2));return n>0?Math.min(1,A.between(from,today())/n):1}
const ahead=()=>steps()-Math.round(planAt()*LIST.length*FIRM);
const standText=()=>{if(today()>=EXAM)return"";const n=ahead(),t=many(Math.abs(n),"step");return n>0?`Du bist ${t} vor dem Plan.`:n<0?`Der Plan ist ${t} vor dir. Hol ihn ein!`:"Du und der Plan seid gleich schnell."};
const roundsToday=()=>T().r[today()]||0;
const goal=()=>{const d=Math.max(1,A.between(today(),EXAM)-LAST);return Math.max(1,Math.min(GOAL,Math.max(Math.ceil(fresh().length/d/NEW),roundsToday()+Math.ceil(due().length/DUE))))};
const groupsDone=()=>KARTEN.filter((g,i)=>LIST.filter(b=>b.g==i).every(b=>lv(b.id)>=FIRM)).map(g=>g[0]);
// What two devices know, put together: the newer state of each card, the higher number of each record
function merge(a,b){if(!b)return a;if(!a)return b;const o={...b,...a,b:{...a.b},r:{...a.r}};
  for(const k in b.b||{}){const x=o.b[k],y=b.b[k];if(!x||(y.r+y.w)>(x.r+x.w)||(y.r+y.w)==(x.r+x.w)&&y.d>x.d)o.b[k]=y}
  for(const d in b.r||{})o.r[d]=Math.max(o.r[d]||0,b.r[d]);
  o.med=(a.med||[0,0,0]).map((n,i)=>Math.max(n,b.med?.[i]||0));for(const k of["best","blitz"])if(a[k]!=null||b[k]!=null)o[k]=Math.max(a[k]||0,b[k]||0);
  if((b.sure?.[1]||0)>(a.sure?.[1]||0))o.sure=b.sure;return o}

// ---------- sounds: each game has its own instrument ----------
let ctx;function tones(list,vol=.12){if(T().mute)return;try{ctx??=new(window.AudioContext||webkitAudioContext)();if(ctx.state=="suspended")ctx.resume();
  for(const[at,hz,len=.16]of list){const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;o.type=W.tone?.[0]||"triangle";o.frequency.value=hz*(W.tone?.[1]||1);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len)}}catch(e){}}
const sound=(ok,run=0)=>{const f=2**(Math.min(run,8)/12);ok?tones([[0,523*f],[.08,698*f,.22]]):tones([[0,208,.2],[.1,165,.26]],.1);buzz(ok?12:[30,40,30])};
const fanfare=m=>tones([[0,523],[.11,659],[.22,784],...(m<2?[[.33,1047,.5]]:[])]);

// ---------- people, drawn from a number: the same person looks the same every time ----------
const one_=(a,x)=>a[Math.floor(x*a.length)];
// Herr, Frau or a first name at the start of a sentence
const sexOf=t=>/^(Herr|Tom|Jan|Paul|Ali|Oleg|Marek|Ben|Timur|Sven|Igor|Murat|Kofi|Emil|Lukas|Ahmed|Dario|Viktor|Deniz)\b/.test(t)?"m":"f";
const SKIN=["#f7d6bb","#eabd97","#cf9468","#a36a46","#74492f"],HAIR=["#2a2220","#5b3b25","#a5672f","#dcb567","#8f8f95","#74263a"],WEAR=["#2f6690","#d1495b","#edae49","#3c7a57","#6d597a","#e07a5f","#345995","#8a9a5b"];
/** Head and shoulders in a box of 100 x 110. mood: -1 angry, 0 calm, 1 happy. */
function face(seed,{mood=0,wear,sex=""}={}){const r=rng("p"+seed);for(let i=0;i<3;i++)r();const s=SKIN[Math.floor(r()*5)],kind=one_({m:[0,3,4,6,0,4],f:[1,2,3,5,1,2]}[sex]||[0,1,2,3,4,5,6],r()),h=HAIR[Math.floor(r()*(kind==4?5:6))],w=wear||WEAR[Math.floor(r()*8)],glass=r()<.28,x=kind==5?WEAR[Math.floor(r()*8)]:h;
  const shade=`<rect x="41" y="60" width="18" height="24" rx="8" fill="${s}"/><path d="M41 70c4 5 14 5 18 0v5c-5 6-13 6-18 0z" fill="#000" opacity=".12"/>`;
  const back={1:`<path d="M21 92V46C21 24 33 11 50 11s29 13 29 35v46z" fill="${h}"/>`,2:`<circle cx="50" cy="9" r="10" fill="${h}"/>`,3:[[30,24],[40,14],[53,11],[66,16],[73,27],[25,37],[77,39]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="11" fill="${h}"/>`).join(""),5:`<path d="M19 60C16 28 30 10 50 10s34 18 31 50c-1 15-6 25-11 32H30c-5-7-10-17-11-32z" fill="${x}"/>`}[kind]||"";
  const front={0:`<path d="M25 47C22 23 34 11 51 11c18 0 27 13 24 36-4-9-6-14-11-17-9 4-24 4-31-1-4 5-6 10-8 18z" fill="${h}"/>`,1:`<path d="M26 47C25 27 34 16 50 16s26 11 24 31c-5-5-10-10-13-17-8 9-22 14-35 17z" fill="${h}"/>`,2:`<path d="M26 44C25 25 35 16 50 16s25 9 24 28c-7-10-14-15-24-15s-18 5-24 15z" fill="${h}"/>`,3:`<path d="M27 42c0-14 9-23 23-23s23 9 23 23c-7-8-14-11-23-11s-16 3-23 11z" fill="${h}"/>`,4:`<path d="M27 52c2 24 11 30 23 30s21-6 23-30c-4 8-8 10-12 10H39c-4 0-8-2-12-10z" fill="${h}"/><path d="M25 44c0-8 2-14 6-18l2 12zm50 0c0-8-2-14-6-18l-2 12z" fill="${h}"/>`,5:`<path d="M28 48c0-18 9-27 22-27s22 9 22 27c-5-10-11-14-22-14s-17 4-22 14z" fill="${x}"/>`,6:`<path d="M26 40c0-18 9-28 24-28s24 10 24 28z" fill="${w}"/><path d="M22 38h56v6H22z" fill="#000" opacity=".25"/>`}[kind];
  const eye=mood>.6?`<path d="M36 49q4.5-6 9 0M55 49q4.5-6 9 0" fill="none" stroke="#1d1a18" stroke-width="2.6" stroke-linecap="round"/>`:`<circle cx="41" cy="48" r="2.9" fill="#1d1a18"/><circle cx="59" cy="48" r="2.9" fill="#1d1a18"/>`;
  const brow=mood<-.3?`<path d="M34 38l11 4M66 38l-11 4" stroke="#1d1a18" stroke-width="2.6" stroke-linecap="round"/>`:`<path d="M35 40q5-3 10 0M55 40q5-3 10 0" fill="none" stroke="#1d1a18" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`;
  const my=mood*7,mouth=mood>.6?`<path d="M39 58h22c0 9-5 13-11 13s-11-4-11-13z" fill="#7d2130"/><path d="M41 58h18v3H41z" fill="#fff"/>`:`<path d="M41 ${63-my*.4}Q50 ${63+my} 59 ${63-my*.4}" fill="none" stroke="${kind==4?"#f3d9c8":"#7d2130"}" stroke-width="2.8" stroke-linecap="round"/>`;
  return`<g class="face">${back}<path d="M6 112c0-22 17-33 44-33s44 11 44 33z" fill="${w}"/>${shade}${kind==5?"":`<circle cx="27" cy="49" r="5" fill="${s}"/><circle cx="73" cy="49" r="5" fill="${s}"/>`}<rect x="28" y="20" width="44" height="56" rx="22" fill="${s}"/>${front}${eye}${brow}${mouth}${glass?`<g fill="none" stroke="#1d1a18" stroke-width="2"><circle cx="41" cy="48" r="7.5"/><circle cx="59" cy="48" r="7.5"/><path d="M48.500 47h3"/></g>`:""}</g>`}
/** A standing person, feet at 0/0, about 118 high. hold: drawn in front of the body. */
function figure(seed,{x=0,y=0,k=1,mood=.4,hold="",flip=false,wear}={}){const r=rng("f"+seed),w=wear||WEAR[Math.floor(r()*8)],leg=["#2b2d42","#3d405b","#4a4e69","#1f2937"][Math.floor(r()*4)];
  return`<g transform="translate(${x} ${y}) scale(${flip?-k:k} ${k})"><path d="M-12-46h11v42h-11zM2-46h11v42H2z" fill="${leg}"/><path d="M-15-5h15v6h-15zM1-5h15v6H1z" fill="#1b1b1f"/><path d="M-18-44v-24c0-9 7-14 18.500-14S19-77 19-68v24z" fill="${w}"/><g transform="translate(-24.500 -122) scale(.49)">${face(seed,{mood,wear:w})}</g>${hold}</g>`}
const svg=(w,h,inner,c="",label="",x=0,y=0)=>`<svg class="${c}" viewBox="${x} ${y} ${w} ${h}" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${inner}</svg>`;
const tag=(x,y,bg="#ffd23f",fg="#1c1c1c")=>`<path d="M${x} ${y}l-6-7h12z" fill="${bg}"/><rect x="${x-18}" y="${y-22}" width="36" height="16" rx="3" fill="${bg}"/><text x="${x}" y="${y-9.500}" font-size="12.500" font-weight="900" text-anchor="middle" fill="${fg}" font-family="Source Sans 3">plan</text>`;
const ICON={x:'<path d="M5 5l14 14M19 5L5 19"/>',on:'<path d="M4 9v6h4l5 4V5L8 9zM16 9c1.500 1.800 1.500 4.200 0 6M18.500 6.500c3 3.300 3 7.700 0 11"/>',off:'<path d="M4 9v6h4l5 4V5L8 9zM16 9.500l5 5M21 9.500l-5 5"/>',play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',left:'<path d="M14 6l-6 6 6 6"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>'};
const icon=n=>raw("span","ico",`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`);
function medal(m,big){const c=[["#f5b82e","#c98500"],["#c9d1da","#8a96a3"],["#d98a4e","#9a5523"]][m];return svg(80,92,`<path d="M22 0h14l8 34-14 8zM58 0H44l-8 34 14 8z" fill="var(--akz)"/><circle cx="40" cy="60" r="30" fill="${c[0]}"/><circle cx="40" cy="60" r="23" fill="none" stroke="${c[1]}" stroke-width="3"/><path d="M40 45l4.700 9.600 10.600 1.500-7.700 7.400 1.900 10.500L40 69l-9.500 5 1.900-10.500-7.700-7.400 10.600-1.500z" fill="${c[1]}"/>`,"medal"+(big?" big":""))}
const MEDAL=["Gold","Silber","Bronze"];

// ---------- the ways to answer. Each one calls done(ok) once ----------
let keys=null;                                   // what the keyboard does on this card
const auto=(right,wrong)=>{cur={right,wrong}};     // for the self-test
const ask=t=>el("p","ask",t);
/** Tap one of several answers: opts=[[content, right?], …] */
function choose({opts,done,cls="",keep=false}){let over=false;const box=el("div","ans "+cls),L=keep?opts:shuffle(opts);
  const B=L.map(([c,ok,extra],i)=>{const b=btn("a",c,()=>{if(over)return;over=true;B.forEach((q,j)=>{q.disabled=true;if(L[j][1])q.classList.add("right")});if(!ok)b.classList.add("wrong");done(!!ok,L[i])});if(extra)b.dataset.v=extra;return b});
  keys=e=>{const n=+e.key;if(n>=1&&n<=B.length&&!over){B[n-1].click();return true}};auto(()=>B[L.findIndex(x=>x[1])].click(),()=>B[L.findIndex(x=>!x[1])].click());
  return add(box,B)}
/** One card, two directions. Pull it or use the buttons. */
function swipe({front,yes,no,ok,done,stamp}){let over=false,x0=null,dx=0;const c=el("div","swipe",front),mark=el("b","stamp");c.append(mark);
  const end=v=>{if(over)return;over=true;c.style.transform="";c.classList.add(v?"to-r":"to-l",v===ok?"good":"poor");mark.textContent=stamp?.[ok?0:1]||(ok?yes:no);mark.classList.add(ok?"y":"n");l.disabled=r.disabled=true;(ok?r:l).classList.add("right");if(v!==ok)(v?r:l).classList.add("wrong");done(v===ok)};
  c.addEventListener("pointerdown",e=>{if(over||e.button)return;x0=e.clientX;dx=0;try{c.setPointerCapture(e.pointerId)}catch(x){}c.classList.add("held")});
  c.addEventListener("pointermove",e=>{if(x0==null||over)return;dx=e.clientX-x0;c.style.transform=`translateX(${dx}px) rotate(${dx/24}deg)`;c.dataset.to=dx>40?"r":dx<-40?"l":""});
  const up=()=>{if(x0==null)return;x0=null;c.classList.remove("held");c.style.transform="";c.dataset.to="";if(Math.abs(dx)>70)end(dx>0)};c.addEventListener("pointerup",up);c.addEventListener("pointercancel",()=>{dx=0;up()});
  const l=btn("a no",no,()=>end(false)),r=btn("a yes",yes,()=>end(true));keys=e=>{if(e.key=="ArrowLeft"||e.key=="1"){end(false);return true}if(e.key=="ArrowRight"||e.key=="2"){end(true);return true}};auto(()=>end(ok),()=>end(!ok));
  return[c,el("div","ans two",l,r)]}
/** Tap one word in a sentence. hits = the right words */
function word({text,hits,done,cls=""}){let over=false;const H=hits.map(norm),B=[],p=de("p","words "+cls);
  text.split(/\s+/).forEach((w,i)=>{const ok=H.includes(norm(w)),b=btn("wd",w,()=>{if(over)return;over=true;B.forEach(q=>{q.disabled=true;if(q.dataset.ok)q.classList.add("right")});if(!ok)b.classList.add("wrong");done(ok,w)});if(ok)b.dataset.ok=1;B.push(b);p.append(b," ")});
  keys=null;auto(()=>B.find(b=>b.dataset.ok).click(),()=>B.find(b=>!b.dataset.ok).click());return p}
/** Tap one sentence of a text. ok = numbers of the right ones */
function sentence({parts,ok,done,cls=""}){let over=false;const p=de("p","sents "+cls),B=parts.map((s,i)=>btn("st",s,()=>{if(over)return;over=true;B.forEach((q,j)=>{q.disabled=true;if(ok.includes(j))q.classList.add("right")});if(!ok.includes(i))B[i].classList.add("wrong");done(ok.includes(i),i)}));
  B.forEach(b=>p.append(b," "));keys=e=>{const n=+e.key;if(n>=1&&n<=B.length&&!over){B[n-1].click();return true}};auto(()=>B[ok[0]].click(),()=>B[parts.findIndex((_,i)=>!ok.includes(i))]?.click());return p}
/** Put the pieces in the right order. One slip is allowed. */
function tiles({parts,done,cls="",start=""}){let n=0,bad=0,over=false;const line=de("p","line",start?start+" ":"",el("i","gap"," ")),box=de("div","tiles "+cls);const B=shuffle(parts.map((_,i)=>i)).map(i=>{const b=btn("ti",parts[i],()=>tap(i,b));b.dataset.n=i;return b});
  const end=ok=>{over=true;B.forEach(b=>b.disabled=true);line.replaceChildren(start?start+" ":"",parts.join(" "));line.classList.add(ok?"right":"wrong");done(ok)};
  function tap(i,b){if(over)return;if(parts[i]===parts[n]){b.disabled=true;b.classList.add("used");line.lastChild.before(parts[i]+" ");n++;if(n==parts.length)end(bad<2)}else{b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake");buzz(20);if(++bad>2)end(false)}}
  keys=null;auto(()=>{while(!over){const b=B.find(b=>!b.disabled&&parts[b.dataset.n]===parts[n]);b.click()}},()=>{while(!over){const b=B.find(b=>!b.disabled&&parts[b.dataset.n]!==parts[n]);if(!b)return end(false);b.click()}});
  return[line,add(box,B)]}
/** Type the words that are in {brackets}. ß = ss, ä = ae. */
function gaps({text,done,hint=""}){let over=false;const IN=[],p=de("p","gaptext");text.split(/(\{[^}]+\})/).forEach(t=>{if(t[0]!="{")return p.append(t);const alts=t.slice(1,-1).split("|"),w=alts[0],i=el("input","gi");Object.assign(i,{autocapitalize:"off",autocomplete:"off",spellcheck:false,enterKeyHint:"done"});i.setAttribute("aria-label","Lücke "+(IN.length+1));i.style.width=Math.max(3,Math.min(15,w.length*.72+1.4))+"em";i.dataset.w=w;i.alts=alts;IN.push(i);p.append(i)});
  const go=btn("a check","Prüfen",()=>{if(over)return;const e=IN.find(i=>!i.value.trim());if(e){e.focus();return}over=true;go.hidden=true;let ok=true;for(const i of IN){const y=i.alts.some(a=>norm(a)==norm(i.value));i.readOnly=true;i.classList.add(y?"right":"wrong");if(!y){ok=false;i.after(el("b","fix"," "+i.dataset.w))}}done(ok)});
  p.addEventListener("keydown",e=>{if(e.key!="Enter"||over)return;e.preventDefault();e.stopPropagation();const n=IN[IN.indexOf(e.target)+1];n&&!n.value?n.focus():go.click()});
  setTimeout(()=>{if(matchMedia("(pointer:fine)").matches)IN[0]?.focus({preventScroll:true})},60);keys=null;auto(()=>{IN.forEach(i=>i.value=i.dataset.w);go.click()},()=>{IN.forEach(i=>i.value="xx");go.click()});
  return[p,hint?el("p","hint",hint):"",el("div","ans",go)]}
/** The verb is missing: tap the place where it belongs. words = the clause without the verb, at = its place */
function verbPlace({words,verb,at,done,before=""}){let over=false;const box=de("p","places",before?before+" ":""),B=[];words.concat(null).forEach((w,i)=>{const b=btn("pl","",()=>{if(over)return;over=true;B.forEach((q,j)=>{q.disabled=true;if(j==at){q.classList.add("right");q.textContent=verb}});if(i!=at)b.classList.add("wrong");done(i==at)});b.setAttribute("aria-label",w?"Verb vor "+w:"Verb am Ende");B.push(b);box.append(b);if(w)box.append(el("span","",w))});
  keys=null;auto(()=>B[at].click(),()=>B[at?0:1].click());return[de("p","verb",verb),box]}
/** Build a word from its letters; the first one is given. */
function letters({word:w,done}){let n=1,bad=0,over=false;const L=[...w],line=de("p","letters"),show=()=>{line.replaceChildren(...L.map((c,i)=>el("span",i<n?"":"open",i<n||c==" "?c:"·")));line.setAttribute("aria-label",w.slice(0,n))};show();
  const end=ok=>{over=true;B.forEach(b=>b.disabled=true);n=L.length;show();line.classList.add(ok?"right":"wrong");done(ok)};
  const B=shuffle(L.slice(1).filter(c=>c!=" ")).map(c=>btn("ti lt",c,e=>{if(over)return;const b=e.currentTarget;if(L[n]==" ")n++;if(c==L[n]){b.disabled=true;b.classList.add("used");n++;if(L[n]==" ")n++;show();if(n>=L.length)end(bad<2)}else{b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake");if(++bad>2)end(false)}}));
  keys=e=>{if(over||e.key.length!=1)return;const b=B.find(b=>!b.disabled&&b.textContent.toLowerCase()==e.key.toLowerCase()&&b.textContent==L[L[n]==" "?n+1:n])||B.find(b=>!b.disabled&&b.textContent.toLowerCase()==e.key.toLowerCase());if(b){b.click();return true}};
  auto(()=>{while(!over){if(L[n]==" ")n++;B.find(b=>!b.disabled&&b.textContent==L[n]).click()}},()=>end(false));return[line,add(de("div","tiles"),B)]}
/** Loudspeaker with waves. Starts by itself; tap to hear it again. limit = how often, each(n) after every start */
function listen(src,{after,limit=0,label="Noch einmal hören",rate=1,each}={}){let first=true;const b=btn("ear","",()=>run());b.n=0;b.setAttribute("aria-label",label);b.append(raw("span","waves","<i></i><i></i><i></i><i></i><i></i>"));const me=gen;
  const run=()=>{if(limit&&b.n>=limit)return;b.n++;each?.(b.n);b.classList.add("on");Promise.resolve(A.play(src,()=>{b.classList.remove("on");if(limit&&b.n>=limit)b.disabled=true;if(first&&me==gen){first=false;after?.()}},rate)).then(ok=>{if(ok===false){b.n--;b.classList.remove("on")}})};
  b.quiet=()=>b.classList.remove("on");setTimeout(()=>{if(me==gen&&b.isConnected)run()},150);return b}
/** A listening card: extra points if you need it only once. once = like in the exam. Gives the button, the line below it and plus() */
function hear(src,{once=false,rate=1,after}={}){const p=el("p","bonus"),b=listen(src,{limit:once?1:0,rate,after,each:n=>{p.textContent=once?"Nur einmal"+(rate>1?" und ein bisschen schneller":", wie in der Prüfung"):n==1?"5 Extrapunkte, wenn einmal reicht":n==2?"Jetzt noch 2 Extrapunkte":"Hör es so oft, wie du willst"}});return{b,p,plus:()=>once?5:[5,2][b.n-1]||0}}
/** Plays the right answer after a card and gives a button for it */
function model(src){const b=btn("again",[icon("on"),"Noch einmal hören"],()=>A.play(src));setTimeout(()=>{if(b.isConnected)A.play(src)},420);return el("div","stay",b)}
/** What was said, with the sentence that decides */
function talk(src,lines,at=-1){const d=el("div","talk stay"),again=btn("again",[icon("on"),"Noch einmal hören"],()=>A.play(src));lines.forEach(([v,t],i)=>d.append(de("p",(v==lines[0][0]?"":"r")+(i==at?" hl":""),t)));d.prepend(again);return d}
// a long text in up to n pieces, never one word alone
const cut=(t,n=7)=>{const w=t.split(/\s+/),k=Math.max(2,Math.ceil(w.length/n)),o=[];let c=[];const put=()=>{if(c.length)o.push(c.join(" "));c=[]};for(const x of w){c.push(x);if(c.length>=k||c.length>1&&/[.?!:,]$/.test(x))put()}if(c.length==1&&o.length&&!/[.?!]$/.test(o.at(-1))){o[o.length-1]+=" "+c[0];c=[]}put();return o};
let hush=false,talkEnd=null;   // hush: "I can't speak now" for the rest of this visit; talkEnd closes the microphone
/** Speak aloud. While you talk the box has the class "loud", --v = loudness and --p = how much of min is said. Then you compare with the model and decide yourself.
    model, src = its text and audio; min = seconds of speech for the bonus; pic = svg that reacts; quiet() = the same task without speaking */
function speak({model,src,min=3,pic="",check="Hast du es so gesagt?",quiet,done}){
  const box=el("div","speak"),me=gen,here=()=>me==gen&&box.isConnected;let st=null,h=null,rec=null,own=null,said=0,stopp=0,last=0,floor=.02,first=0,live=false,over=false,off="";
  const silent=()=>{A.stop();talkEnd?.();box.replaceChildren(...[quiet?quiet():tiles({parts:cut(model),done})].flat(9).filter(y=>y!=null&&y!==""),btn("quiet",[icon("mic"),"Doch sprechen"],()=>{hush=false;ready()}));box.classList.add("still")};
  const shut=()=>{clearInterval(h);h=null;live=false;try{if(rec?.state=="recording")rec.stop()}catch(e){}const t=st;st=null;setTimeout(()=>t?.getTracks().forEach(x=>x.stop()),60);if(talkEnd===shut)talkEnd=null;box.classList.remove("loud","rec")};
  function ready(){box.classList.remove("still","cmp");const line=el("p","bonus",A.mic?"Tippe und sprich. 5 Extrapunkte, wenn du nie 2 Sekunden Pause machst.":"Tippe und sprich, dann tippe auf Fertig."),b=btn("mic","",()=>live?compare():go(b,line));b.append(icon("mic"));b.setAttribute("aria-label","Jetzt sprechen");
    box.replaceChildren(...[pic?raw("div","sp-pic",pic):"",b,line,btn("quiet","Ich kann jetzt nicht sprechen",()=>{hush=true;silent()})].filter(Boolean));
    keys=e=>{if((e.key==" "||e.key=="Enter")&&!e.target.closest?.("button")){b.click();return true}};auto(()=>{compare();cur.right()},()=>{compare();cur.wrong()})}
  async function go(b,line){if(live)return;live=true;A.stop();box.classList.add("rec");box.querySelector(".quiet")?.remove();b.replaceChildren("Fertig");b.setAttribute("aria-label","Fertig");talkEnd=shut;const t0=performance.now();let an=null,buf;const now=()=>(performance.now()-t0)/1000;
    try{ctx??=new(window.AudioContext||webkitAudioContext)();if(ctx.state=="suspended")ctx.resume()}catch(e){}
    h=setInterval(()=>{if(!here())return shut();const t=now();if(t>120)return compare();if(!an){line.textContent=Math.floor(t)+" s"+off;box.style.setProperty("--v",.35);box.style.setProperty("--p",Math.min(1,t/min/1.500).toFixed(2));return}
      an.getFloatTimeDomainData(buf);let v=0;for(const x of buf)v+=x*x;v=Math.sqrt(v/buf.length);floor=v<floor?v:Math.min(.05,floor*1.006);const on=v>Math.max(.008,floor*2.6);
      if(on){if(!first)first=t;else if(t-last>.5)stopp=Math.max(stopp,t-last);if(last&&t-last<.5)said+=t-last;last=t}
      box.classList.toggle("loud",!!first&&t-last<1);box.style.setProperty("--p",Math.min(1,said/min).toFixed(2));box.style.setProperty("--v",Math.min(1,v*7).toFixed(2));line.textContent=!first?"Ich höre zu":t-last>1.200?"Sprich weiter":Math.round(said)+" s"},70);
    if(A.mic)try{const s=await A.mic();if(!live||!here()){s.getTracks().forEach(x=>x.stop());return}st=s;try{an=ctx.createAnalyser();an.fftSize=2048;buf=new Float32Array(an.fftSize);ctx.createMediaStreamSource(s).connect(an)}catch(e){an=null}
      try{const ch=[];rec=new MediaRecorder(s);rec.ondataavailable=e=>ch.push(e.data);rec.onstop=()=>{own=URL.createObjectURL(new Blob(ch,{type:rec.mimeType}));if(here())box.querySelector(".mine")?.removeAttribute("hidden")};rec.start()}catch(e){rec=null}}catch(e){off=". Das Mikrofon ist hier aus. Sprich trotzdem."}
    if(!an)box.classList.add("loud")}
  function compare(){const heard=first>0,plus=heard&&said>=min*.6&&stopp<2?5:0,had=!!st;shut();box.classList.add("cmp");const play=btn("again",[icon("on"),"Muster hören"],()=>src&&A.play(src)),mine=btn("again mine",[icon("play"),"Dich selbst hören"],()=>{if(own)A.play(own)});mine.hidden=!own;
    const end=ok=>{if(over)return;over=true;keys=null;yes.disabled=no.disabled=true;(ok?yes:no).classList.add(ok?"right":"wrong");done(ok,ok?plus:0)},no=btn("a","Noch nicht",()=>end(false)),yes=btn("a","Ja, habe ich",()=>end(true));
    box.replaceChildren(el("p","soft",heard?`Du hast ${Math.max(1,Math.round(said))} Sek. gesprochen. ${stopp<.8?"Keine lange Pause.":`Längste Pause: ${stopp.toFixed(1).replace(".",",")} Sek.`}${plus?" 5 Extrapunkte.":""}`:had?"Ich habe nichts gehört. Ist das Mikrofon an?":"Vergleiche mit dem Muster."),de("p","model",model),el("div","both stay",src?play:"",mine),el("p","ask push",check),el("div","ans two",no,yes));
    if(src)A.play(src);keys=e=>{if(e.key=="1"||e.key=="ArrowLeft"){end(false);return true}if(e.key=="2"||e.key=="ArrowRight"){end(true);return true}};auto(()=>end(true),()=>end(false))}
  hush?silent():ready();return box}
/** Digits into a mask like "__:__ Uhr". given = how many are there already, quick = no check button */
function keypad({mask,answer,given=0,quick=false,done}){const want=answer.replace(/\D/g,"");let v=want.slice(0,given),over=false;const line=de("p","dial"),pad=el("div","ans pad"+(quick?" quick":""));
  const show=()=>{let i=0;line.replaceChildren(...[...mask].map(c=>{if(c!="_")return el("span","",c==" "?"\u2002":c);const x=el("b",i<v.length?i<given?"given":"":"open",v[i]??"·");i++;return x}));if(ok)ok.disabled=v.length<want.length};
  const end=()=>{over=true;const y=v==want;show();line.classList.add(y?"right":"wrong");pad.querySelectorAll("button").forEach(b=>b.disabled=true);done(y)};
  const put=c=>{if(over||v.length>=want.length)return;v+=c;show();if(quick&&v.length==want.length)end()},del=()=>{if(!over&&v.length>given){v=v.slice(0,-1);show()}};
  const key=(c,t,f,l)=>{const b=btn("key "+c,t,f);if(l)b.setAttribute("aria-label",l);return b},ok=quick?null:key("ok","Prüfen",()=>{if(!over&&v.length==want.length)end()});
  pad.append(...[1,2,3].map(n=>key("",String(n),()=>put(n))),key("del","⌫",del,"Letzte Ziffer löschen"),...[4,5,6,0,7,8,9].map(n=>key("",String(n),()=>put(n))),...(ok?[ok]:[]));show();
  keys=e=>{if(over)return;if(/^\d$/.test(e.key)){put(e.key);return true}if(e.key=="Backspace"){del();return true}if(e.key=="Enter"&&v.length==want.length&&!quick){end();return true}};
  auto(()=>{v=want;end()},()=>{v=want.slice(0,-1)+(+want.at(-1)+1)%10;end()});return[line,pad]}
/** For the 60 seconds: very short clips. items=[[clip, voice, text, value], …], ways(item)=[[content, right?], …] */
function snap(card,hit,over,{items,ways,title,cls=""}){let q=[];const next=()=>{if(over()||!card.isConnected)return;gen++;if(!q.length)q=shuffle(items);const x=q.pop(),ear=listen(`a/${x[0]}.mp3`),said=de("p","said","\u00a0");let got=false;
  card.replaceChildren(ear,said,ask(title),choose({cls,keep:true,opts:ways(x),done:ok=>{if(got)return;got=true;keys=null;A.stop();ear.quiet();hit(null,ok);said.textContent=x[2];setTimeout(next,ok?380:1700)}}))};next()}

/** For the 60 seconds: a text you know by heart, piece after piece. gen() gives {title, parts}. */
function flow(card,hit,over,gen){let L=[],i=0,seen=[],title="";const next=()=>{if(over()||!card.isConnected)return;if(i>=L.length){const g=gen();L=g.parts;title=g.title;i=0;seen=[]}
    const good=L[i],rest=L.filter(x=>x!==good),far=L.slice(i+1).filter(x=>x!==good);let got=false;
    card.replaceChildren(ask(title),de("p","flow",(seen.length?seen.slice(-6).join(" "):"")+" ",el("i","gap"," ")),choose({opts:[[de("span","",good),true],[de("span","",one(far.length>1&&Math.random()<.7?far:rest)),false]],done:ok=>{if(got)return;got=true;keys=null;hit(null,ok);seen.push(good);i++;setTimeout(next,ok?190:1300)}}))};next()}
/** For the 60 seconds: halves that belong together. pairs=[[left, right, card], …] */
function board(card,hit,over,pairs){const first=t=>t.split(" ")[0];let q=[],open=[],sel=null;const L=el("div","half"),R=el("div","half r");card.replaceChildren(el("div","board push",L,R));
  const take=()=>{for(let n=0;n<pairs.length*2;n++){if(!q.length)q=shuffle(pairs);const p=q.pop();if(!open.some(o=>o[0]===p[0]||first(o[1])===first(p[1])||o[1]===p[1]))return p}return null};
  const tile=(p,side)=>{const b=btn("bt",p[side],()=>tap(b));b.lang="de";b.p=p;b.side=side;return b};
  const clear=()=>{sel?.classList.remove("on");sel=null};
  function tap(b){if(over()||b.disabled)return;if(!sel||sel.side==b.side){clear();sel=b;b.classList.add("on");return}const a=sel;clear();
    if(a.p===b.p){a.disabled=b.disabled=true;a.classList.add("right");b.classList.add("right");hit(b.p[2],true);const l=a.side?b:a,r=a.side?a:b;open.splice(open.indexOf(a.p),1);setTimeout(()=>{if(over())return;const p=take();if(!p){l.remove();r.remove();return}open.push(p);l.replaceWith(tile(p,0));const gone=[...R.children].filter(x=>x.disabled);r.replaceWith(tile(p,1))},260)}
    else{for(const x of[a,b]){x.classList.remove("shake");void x.offsetWidth;x.classList.add("shake")}hit(a.p[2],false)}}
  for(let i=0;i<5;i++){const p=take();if(p)open.push(p)}L.append(...open.map(p=>tile(p,0)));R.append(...shuffle(open).map(p=>tile(p,1)));keys=null;
  auto(()=>{const l=[...L.children].find(x=>!x.disabled),r=[...R.children].find(x=>x.p===l.p);l.click();r.click()},()=>{const l=L.children[0],r=[...R.children].find(x=>x.p!==l.p);l.click();r.click()})}

const kit={el,de,raw,btn,add,many,shuffle,one,rng,norm,ask,choose,swipe,word,sentence,tiles,gaps,verbPlace,letters,listen,hear,talk,speak,model,cut,keypad,snap,flow,board,face,figure,sexOf,svg,tag,icon,auto,lv,buzz,
  list:()=>LIST,by:id=>BY[id],group:b=>LIST.filter(x=>x.g==b.g),others:(b,n,f)=>shuffle(LIST.filter(x=>x!==b&&(!f||f(x)))).slice(0,n),keys:f=>{keys=f},app:()=>A,tones,SKIN,HAIR,WEAR,
  esc:s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))};

// ---------- what a round contains ----------
function pile(ids){
  if(W.pile&&!ids)return W.pile({due:due(),fresh:fresh(),known:known(),NEW,DUE,lv});
  const old=ids?shuffle(ids.filter(b=>lv(b.id)>=0)).slice(0,DUE):due().slice(0,DUE),pool=ids?ids.filter(b=>lv(b.id)<0):W.order?W.order(fresh()):fresh();
  const neu=pool.slice(0,!ids&&old.length>=DUE?2:NEW),rest=old.map(b=>({b}));const want=BEST-rest.length-2*neu.length;
  if(want>0){const has=new Set([...old,...neu]),more=shuffle(known().filter(b=>!has.has(b))).sort((a,b)=>lv(a.id)-lv(b.id));rest.push(...more.slice(0,want).map(b=>({b})))}
  return[...neu.map(b=>({b,neu:true})),...shuffle([...rest,...neu.map(b=>({b,two:true}))])]}
const level=x=>{const s=lv(x.b.id);return x.lvl??(x.two?1:s<1?0:s<3?s:1+Math.floor(Math.random()*3))};

// ---------- one round ----------
const inGame=on=>{playing=on;document.body.classList.toggle("ingame",on);talkEnd?.();if(!on){keys=null;cur=null;gen++;A.stop();W.leave?.()}scrollTo(0,0)};
function frame(right){inGame(true);const bar=el("i"),pts=el("b","g-pts",right),run=el("span","g-run"),race=el("span","g-race"),strip=el("div","g-strip"),card=el("div","g-card"),sheet=el("div","g-sheet");sheet.hidden=true;sheet.setAttribute("role","status");
  const x=btn("g-x","",()=>home());x.append(icon("x"));x.setAttribute("aria-label","Runde beenden");
  host.replaceChildren(el("div","game",el("div","g-top",x,el("div","g-bar",bar),pts),el("div","g-sub",run,race),strip,card,sheet));
  return{pts,run,race,card,sheet,strip,bar:p=>bar.style.width=Math.max(0,Math.min(100,p))+"%",gap:(n,who)=>{race.textContent=n>0?`${n} vor ${who}`:n<0?`${-n} hinter ${who}`:`gleich mit ${who}`;race.classList.toggle("up",n>0)}}}
function round(ids,given){
  const Q=given||pile(ids);if(W.clip)for(const x of Q)for(const c of W.clips?W.clips(x.b):[W.clip(x.b)])A.load(c).catch(()=>{});const R={ok:0,n:0,pts:0,run:0,up:new Set,bad:new Set,hist:[]},F=frame("0"),best=T().best,before=steps(),doneBefore=groupsDone();let total=Q.length,shown=0;
  const z=last=>({i:shown,total,right:R.ok,run:R.run,last,pts:R.pts,ctx:Q.ctx,hist:R.hist});
  const stand=last=>{F.bar((total-Q.length)/total*100);F.pts.textContent=R.pts;F.run.textContent=R.run>1?R.run+" hintereinander":"";if(best&&R.n)F.gap(Math.round(R.pts-best*R.n),"deiner besten Runde");if(W.strip)F.strip.innerHTML=W.strip(z(last))};
  function count(x,ok,sure,plus){R.hist.push(ok);if(!x.again){R.n++;if(ok)R.ok++}if(note(x.b.id,ok)>0)R.up.add(x.b.id);R.run=ok?R.run+1:0;sound(ok,R.run);
    R.pts=Math.max(0,R.pts+(!ok?0:x.again?RETRY:PT+Math.min(RUN,R.run-1)+(plus||0))+(sure?ok?SURE:-SURE:0));if(sure){const s=T().sure;s[1]++;if(ok)s[0]++}
    if(!ok){R.bad.add(x.b.id);if((x.times||0)<3&&!x.last){Q.splice(LATER,0,{b:x.b,again:true,times:(x.times||0)+1,lvl:x.used});total++}}A.save();stand(ok)}
  function next(){const x=Q.shift();if(!x)return finish();gen++;talkEnd?.();A.stop();scrollTo(0,0);shown++;if(shown>1)W.fresh?.();let sure=false,over=false;F.sheet.hidden=true;F.sheet.className="g-sheet";
    const s=btn("sure","Ich bin sicher",()=>{if(over)return;sure=!sure;s.setAttribute("aria-pressed",sure)});s.setAttribute("aria-pressed","false");s.title="3 Extrapunkte, wenn es richtig ist, 3 weniger, wenn nicht";x.used=level(x);
    const body=W.card(x.b,x.used,(ok,info={})=>{if(over)return;over=true;s.disabled=true;keys=null;count(x,ok,sure,info.plus);W.react?.(F.card,ok);
      const why=info.why??W.why?.(x.b)??"",go=btn("next","Weiter",()=>{if(performance.now()-t0>260)next()}),t0=performance.now();F.sheet.classList.add(ok?"good":"bad");
      F.sheet.replaceChildren(add(el("div","g-say"),el("p","g-head",ok?sure?"Sicher und richtig.":R.run>4?one(["Nicht zu stoppen!","Was für ein Lauf!","Du bist in Form!"]):one(["Richtig.","Ja.","Genau.","Gut."]):sure?"Du warst sicher, aber:":"Noch nicht."),info.right?de("p","g-right",info.right):"",why?raw("p","g-why",why):"",info.more||""),go);
      F.sheet.hidden=false;F.sheet.onclick=e=>{if(!e.target.closest("button,a,.stay"))go.click()};go.focus({preventScroll:true,focusVisible:false});const o=F.sheet.offsetHeight;F.card.style.paddingBottom=o+12+"px"},{second:!!x.two,again:!!x.again,z:z(null),x});
    F.card.style.paddingBottom="";F.card.replaceChildren(...[body].flat(9).filter(y=>y!=null&&y!==""),W.nosure?.(x.b,x.used)||hush&&W.speaks?"":s);if(W.strip)F.strip.innerHTML=W.strip(z(null));F.card.classList.remove("in");void F.card.offsetWidth;F.card.classList.add("in")}
  function finish(){const q=R.n?R.pts/R.n:0,counts=R.n>=BEST,rec=counts&&q>(best||0),m=R.ok>=R.n*GOLD?0:R.ok>=R.n*SILVER?1:2,more=steps()-before,S=T();S.r[today()]=(S.r[today()]||0)+1;S.med[m]++;if(rec)S.best=q;A.save(true);inGame(false);fanfare(m);
    const names=l=>l.map(id=>BY[id]),chips=(t,l,c)=>l.length?[el("h3","",t),el("ul","chips "+c,l.slice(0,8).map(b=>de("li","",W.name(b))))]:"";const up=[...R.up].filter(k=>!R.bad.has(k)),won=groupsDone().filter(t=>!doneBefore.includes(t));
    const bars=()=>{const max=Math.max(q,best||0,1),row=(t,n,c)=>{const i=el("i",c);i.style.width=n/max*100+"%";return el("div","",el("span","",t),el("div","",i),el("b","",n.toFixed(1)))};return el("div","duel",row("Diese Runde",q,"me"),best?row("Beste Runde",best,""):"",el("small","",rec?best?"Eine neue beste Runde. Punkte pro Karte.":"Deine erste beste Runde. Schlag sie! Punkte pro Karte.":"Punkte pro Karte"))};
    host.replaceChildren(el("div","end m"+m,W.end?raw("div","endpic",W.end({m,right:R.ok,n:R.n,ctx:R.ctx})):"",raw("div","",medal(m,true)),el("p","huge",`${R.ok} von ${R.n}`),el("p","soft",`${MEDAL[m]}: beim ersten Versuch richtig${W.praise?". "+W.praise[m]:""}`),counts?bars():"",
      more?el("p","soft",el("b","",(more>0?"+":"−")+many(Math.abs(more),"step"))," auf deinem Weg. ",standText()):"",won.map(t=>el("p","won","Geschafft: ",de("b","",t))),btn("go","Noch eine Runde",()=>round(ids)),btn("quiet","Für jetzt fertig",()=>home()),chips("Das sitzt jetzt",names(up.filter(k=>lv(k)>=FIRM)),"firm"),chips("Stärker geworden",names(up.filter(k=>lv(k)<FIRM)),"mid"),chips("Kommt morgen wieder",names([...R.bad]),"low")));scrollTo(0,0);W.rounds?.(R)}
  if(Q.ctx)R.ctx=Q.ctx;stand(null);next()}

// ---------- 60 seconds against your own record ----------
function blitz(){if(W.clip&&EXTRA)A.load("a/z_1.mp3").catch(()=>{});const secs=W.blitz?.secs||60,F=frame("0"),end=performance.now()+secs*1000;let q=[],pts=0,run=0,over=false;const me={},rec=T().blitz;document.body.classList.add("fast");
  const clock=setInterval(()=>{const r=end-performance.now();F.bar(r/secs/10);if(rec)F.gap(pts-Math.round(rec*(1-Math.max(0,r)/secs/1000)),"deinem Rekord");if(playing&&F.card.isConnected&&r>0)return;over=true;clearInterval(clock);document.body.classList.remove("fast");if(playing&&F.card.isConnected)finish()},100);
  const hit=(id,ok)=>{if(over)return;if(id){const o=T().b[id];if(o){if(ok)o.r++;else{o.w++;o.f=o.d=today();o.j=1}}}if(ok)pts++;run=ok?run+1:0;sound(ok,run);F.pts.textContent=pts;F.run.textContent=run>1?run+" hintereinander":"";if(W.strip)F.strip.innerHTML=W.strip({i:pts,total:0,right:pts,run,last:ok,pts,blitz:true});A.save()};
  if(W.strip)F.strip.innerHTML=W.strip({i:0,total:0,right:0,run:0,last:null,pts:0,blitz:true});
  if(W.blitz?.start){gen++;W.blitz.start(F.card,hit,()=>over)}
  else{const next=()=>{if(over||!F.card.isConnected)return;gen++;if(!q.length)q=shuffle(known().length>=6?known():LIST.slice(0,12));const b=q.pop();let got=false;F.card.replaceChildren(...[W.card(b,0,ok=>{if(got||over)return;got=true;keys=null;hit(b.id,ok);W.react?.(F.card,ok);setTimeout(next,ok?320:1500)},{blitz:true,z:{}})].flat(9).filter(y=>y!=null&&y!==""));F.card.classList.remove("in");void F.card.offsetWidth;F.card.classList.add("in")};next()}
  function finish(){const old=T().blitz||0;if(pts>old)T().blitz=pts;A.save(true);inGame(false);fanfare(pts>old?0:2);
    host.replaceChildren(el("div","end",el("p","huge",String(pts)),el("p","soft",pts>old?old?`Ein neuer Rekord. Vorher waren es ${old}.`:"Dein erster Rekord. Schlag ihn!":`Dein Rekord ist ${old}.`),btn("go","Noch einmal",blitz),btn("quiet","Für jetzt fertig",()=>home())));scrollTo(0,0)}}

// ---------- the first page ----------
const status=b=>{const s=lv(b.id);return s<0?0:s>=FIRM?2:1};
function home(){inGame(false);document.body.classList.remove("fast");if(!host?.isConnected)return;const S=T(),first=!Object.keys(S.r).length,firm=LIST.filter(b=>status(b)==2).length,days=A.between(today(),EXAM),n=roundsToday(),g=goal();
  const z={list:LIST.map(status),p:steps()/(LIST.length*FIRM),plan:planAt(),firm,all:LIST.length,ahead:ahead(),first,day:today()};
  const scene=el("section","scene"),mute=btn("mute","",()=>{S.mute=!S.mute;A.save();mute.replaceChildren(icon(S.mute?"off":"on"));mute.setAttribute("aria-label",S.mute?"Töne aus":"Töne an")});mute.append(icon(S.mute?"off":"on"));mute.setAttribute("aria-label",S.mute?"Töne aus":"Töne an");
  scene.append(raw("div","pic",W.scene(z)),el("div","sc-top"+(APP.title.length>13?" long":""),el("h1","",APP.title),el("p","sc-days",days>0?"noch "+many(days,"day"):days==0?"Die Prüfung ist heute":"")),mute,first?el("div","sc-num first",W.lang=="de"?de("b","",W.game):el("b","",W.game)):el("div","sc-num",el("b","",String(firm)),el("span","",`von ${LIST.length} ${W.unit||"Karten"} geschafft`)));
  const go=btn("go","",()=>round());go.append(el("span","",first?"Erste Runde starten":n?"Noch eine Runde":"Runde starten"),el("small","",W.time||"ungefähr 3 Minuten"));
  const dots=el("div","rounds");dots.setAttribute("role","img");dots.setAttribute("aria-label",`${n} von ${g} Runden heute`);for(let i=0;i<Math.max(g,n);i++)dots.append(el("i",i<n?"full":""));
  const tile=(t,s,f)=>btn("tile",[el("b","",t),el("small","",s)],f),ex=A.examTile();
  const groups=KARTEN.map((k,i)=>{const L=LIST.filter(b=>b.g==i),f=L.filter(b=>status(b)==2).length;const b=btn("grp",[W.lang2=="en"?el("b","",k[0]):de("b","",k[0]),el("span","gd",L.map(x=>el("i","s"+status(x))))],()=>station(i));b.setAttribute("aria-label",`${k[0]}, ${f} von ${L.length} geschafft`);return b});
  host.replaceChildren(scene,el("div","homebody",el("div","startrow",go),el("p","stand",first?W.how:standText()),first?"":el("div","todayrow",dots,el("span","",n>=g?"Das Ziel für heute ist geschafft.":`${n} von ${many(g,"round")} heute`),due().length?el("span","soft",many(due().length,"card")+" zum Wiederholen"):""),
    el("div","twotiles",tile(W.blitz?.name||(W.blitz?.secs||60)+" Sekunden",S.blitz?"Dein Rekord: "+S.blitz:W.blitz?.note||"Wie viele schaffst du?",blitz),tile(ex.title,ex.note,ex.go)),
    S.med.some(Boolean)?el("div","medals",S.med.map((m,i)=>m?raw("span","",medal(i)+`<b>${m}</b><span class="vh"> ${MEDAL[i]}</span>`):""),S.sure[1]>4?el("span","soft",`Sicher und richtig: ${Math.round(S.sure[0]/S.sure[1]*100)} %`):""):"",
    el("h2","",W.groups||"Deine Karten"),el("div","grps",groups),whyBox()));scrollTo(0,0)}
function whyBox(){const w=W.reason,d=el("details","whybox",el("summary","","Warum dieses Spiel?"));const L=[["Was die Prüfung will",w.exam],["Was sich in deinen Blättern wiederholt",w.pattern],["Genau das übt das Spiel",w.game],["Warum die Karten wiederkommen",`Jede Karte kommt nach 1, 2, 5, 9 und 14 Tagen wieder, und ein Fehler kommt drei Karten später zurück. Sich selbst testen ist besser als noch einmal lesen (<a href="https://pubmed.ncbi.nlm.nih.gov/25150680/">Rowland 2014</a>), und jeden Tag ein bisschen ist besser als einmal sehr lange (<a href="https://eld.bl.uk/catalog/100152978253_0x000001">Kim &amp; Webb 2022</a>).`],["Warum Punkte und Medaillen",`Spiele mit Zielen und Rückmeldung helfen beim Lernen ein bisschen (<a href="https://link.springer.com/article/10.1007/s10648-019-09498-w">Sailer &amp; Homner 2020</a>). Du läufst nur gegen dich selbst.`],...(w.more||[])];
  for(const[t,h]of L)d.append(el("h3","",t),raw("p","",h));d.append(raw("p","soft",W.own||"Alle Karten hier sind für diese App geschrieben. Sie sind nicht aus einem Buch, und keine Lehrkraft hat sie geprüft. Die echten Prüfungssets bleiben unter „Prüfungssets“. So kannst du dich mit Texten testen, die du noch nicht geübt hast."));return d}
function station(i){const L=LIST.filter(b=>b.g==i),names=["neu","in Arbeit","sitzt"];
  host.replaceChildren(el("div","stat",btn("back",[icon("left"),"Zurück"],()=>home()),W.lang2=="en"?el("h1","",KARTEN[i][0]):de("h1","",KARTEN[i][0]),btn("go","Runde mit diesen "+L.length,()=>round(L)),el("ul","cards",L.map(b=>el("li","s"+status(b),de("span","",W.name(b)),el("small","",names[status(b)]+(T().b[b.id]&&status(b)<2&&T().b[b.id].w?", "+many(T().b[b.id].w,"mistake"):"")))))));scrollTo(0,0)}

// ---------- start ----------
addEventListener("keydown",e=>{if(!playing||!host?.isConnected||e.metaKey||e.ctrlKey||e.altKey)return;if(e.target.matches?.("input,textarea"))return;
  const n=$(".g-sheet:not([hidden]) .next");if(n){if(e.key=="Enter"||e.key==" "||e.key=="ArrowRight"){e.preventDefault();n.click()}return}
  if(keys?.(e))return void e.preventDefault();if(e.key==" "&&!e.target.closest?.("button")){const b=$(".ear");if(b){e.preventDefault();b.click()}}if(e.key=="Escape")home()});
return{kit,merge,busy:()=>playing,
  init(api){A=api;W=window.WELT;LIST=KARTEN.flatMap((g,i)=>g[1].map(([id,d])=>({id,g:i,d})));LIST.forEach(b=>BY[b.id]=b);for(const c of document.querySelectorAll("style[data-welt]"))c.remove();const s=el("style","",W.css||"");s.dataset.welt=1;document.head.append(s)},
  show(h){host=h;home()},
  // for the self-test: answer the open card, go on, look at the state
  test:{list:()=>LIST,round,blitz,station,play:(i,lvl)=>round(null,[{b:LIST[i],lvl,last:true}]),answer:ok=>{const c=cur;cur=null;c?.[ok?"right":"wrong"]();return!!c},next:()=>{const b=$(".next");if(b&&!$(".g-sheet").hidden){b.click();return true}return false},level:l=>{LIST.forEach(b=>{if(l<0)delete T().b[b.id];else T().b[b.id]={s:l,f:today(),r:l,w:0,d:"2026-01-01"}})},state:()=>T(),card:()=>cur}};
})();
