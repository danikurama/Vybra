const $=id=>document.getElementById(id);
const STYLES={Pop:{bpm:112,kick:[0,8,10],snare:[4,12],hat:2,wave:'triangle',words:'pop'},
'Lo-fi':{bpm:78,kick:[0,7,10],snare:[4,12],hat:2,wave:'sine',words:'lo-?fi|chill|study|rain'},
EDM:{bpm:126,kick:[0,4,8,12],snare:[4,12],hat:2,wave:'sawtooth',words:'edm|dance|club|house|techno'},
'Hip hop':{bpm:90,kick:[0,3,10,11],snare:[4,12],hat:1,wave:'square',words:'hip|rap|trap|boom'},
Synthwave:{bpm:100,kick:[0,8],snare:[4,12],hat:2,wave:'sawtooth',words:'synth|retro|80s|drive'},
Ambient:{bpm:66,kick:[],snare:[],hat:0,wave:'sine',words:'ambient|sleep|calm|meditat'}};
const MOODS={Happy:{root:60,scale:[0,2,4,5,7,9,11],prog:[0,4,5,3],words:'happy|joy|sunny|party'},
Sad:{root:57,scale:[0,2,3,5,7,8,10],prog:[0,5,2,6],words:'sad|lonely|miss|cry'},
Dreamy:{root:62,scale:[0,2,4,6,7,9,11],prog:[0,1,0,4],words:'dream|night|float|space'},
Dark:{root:52,scale:[0,1,3,5,7,8,10],prog:[0,1,0,6],words:'dark|angry|intense|horror'}};
let pick={styles:null,moods:null},songs=[];
try{songs=JSON.parse(localStorage.vybra||'[]')}catch(e){}
const save=()=>{try{localStorage.vybra=JSON.stringify(songs)}catch(e){$('status').textContent='Could not save. Your browser storage is full or blocked.'}};
for(const [id,set] of [['styles',STYLES],['moods',MOODS]])for(const k in set){
const b=document.createElement('button');b.textContent=k;b.setAttribute('aria-pressed',false);
b.onclick=()=>{pick[id]=pick[id]===k?null:k;[...$(id).children].forEach(c=>c.setAttribute('aria-pressed',c.textContent===pick[id]))};$(id).append(b)}

function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
async function render(s){
const st=STYLES[s.style],m=MOODS[s.mood],R=rng(s.seed),step=15/st.bpm,bars=s.long?32:16,rate=32000;
const C=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new C(1,Math.ceil((bars*16*step+2)*rate),rate);
const out=c.createDynamicsCompressor();out.connect(c.destination);
const noise=c.createBuffer(1,rate,rate);noise.getChannelData(0).forEach((_,i,d)=>d[i]=R()*2-1);
const hz=n=>440*2**((n-69)/12);
const note=d=>m.root+m.scale[((d%7)+7)%7]+12*Math.floor(d/7);
function env(src,t,len,vol,a=.01){const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.001,t+len);src.connect(g).connect(out);src.start(t);src.stop(t+len)}
function tone(n,t,len,vol,type,a){const o=c.createOscillator();o.type=type;o.frequency.value=hz(n);env(o,t,len,vol,a)}
function hit(t,len,vol,freq){const n=c.createBufferSource(),f=c.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.value=freq;n.connect(f);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);f.connect(g).connect(out);n.start(t);n.stop(t+len)}
function kick(t){const o=c.createOscillator();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);env(o,t,.25,.7,.002)}
const motif=Array.from({length:16},()=>R()<.45?Math.floor(R()*8):null);
for(let b=0;b<bars;b++){
const chord=m.prog[b%4],t0=b*16*step,intro=b<2||b>=bars-2;
for(const i of [0,2,4])tone(note(chord+i),t0,16*step,.07,'triangle',.15);
for(let i=0;i<16;i++){const t=t0+i*step;
if(!intro){if(st.kick.includes(i))kick(t);if(st.snare.includes(i))hit(t,.18,.25,1500);if([0,6,8,14].includes(i))tone(note(chord)-24,t,step*3,.22,'triangle')}
if(st.hat&&i%st.hat==0&&b>0)hit(t,.04,.08,7000);
let d=motif[i];if(b%8>=4&&R()<.3)d=Math.floor(R()*8);
if(d!==null&&b>=2&&b<bars-1)tone(note(chord+d),t,step*(st.bpm<80?6:2.5),st.wave==='sine'||st.wave==='triangle'?.14:.06,st.wave)}}
return c.startRendering()}

function wav(buf){const d=buf.getChannelData(0),v=new DataView(new ArrayBuffer(44+d.length*2));
const w=(o,s)=>[...s].forEach((ch,i)=>v.setUint8(o+i,ch.charCodeAt(0)));
w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,buf.sampleRate,true);v.setUint32(28,buf.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);
d.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));return new Blob([v],{type:'audio/wav'})}
let url,peaks=[],current;const audio=$('audio'),g=$('wave').getContext('2d');
function draw(){g.clearRect(0,0,600,42);const p=audio.currentTime/audio.duration||0;peaks.forEach((v,i)=>{g.fillStyle=i/100<p?'#b2ff00':'#4a4a5c';const h=Math.max(2,v*42);g.fillRect(i*6,(42-h)/2,4,h)})}
audio.ontimeupdate=draw;
const db=new Promise((ok,no)=>{const r=indexedDB.open('vybra',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
db.catch(()=>{});
const idb=async(mode,fn)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('a',mode),q=fn(t.objectStore('a'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
const key=()=>$('key').value.trim();
try{$('key').value=localStorage.vybraKey||''}catch(e){}
$('key').onchange=()=>{try{localStorage.vybraKey=key()}catch(e){}};
async function generate(s){
const input=`Create a ${s.mood.toLowerCase()} ${s.style} song, about ${s.long?3:1} minutes long. ${s.prompt}. `+(s.inst?'Instrumental only, no vocals.':s.lyrics?`Sing these lyrics:\n${s.lyrics}`:'Include sung vocals with original lyrics.');
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key(),'Api-Revision':'2026-05-20'},body:JSON.stringify({model:'lyria-4',input})});
const data=await r.json();if(!r.ok)throw Error(data.error?.message||'Error '+r.status);
const parts=(data.steps||[]).filter(x=>x.type==='model_output').flatMap(x=>x.content||[]),a=parts.find(x=>x.type==='audio');
if(!a)throw Error('No song came back. Try a different description.');
const bytes=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0));
s.words=parts.filter(x=>x.type==='text').map(x=>x.text).join('\n');
return new Blob([bytes],{type:a.mime_type||'audio/mpeg'})}
const ext=b=>b.type.includes('wav')?'.wav':'.mp3';
async function load(s){
if(s.ai){try{const blob=await idb('readonly',o=>o.get(s.seed));if(!blob)throw 0;peaks=Array(100).fill(.25);URL.revokeObjectURL(url);url=URL.createObjectURL(blob);audio.src=url;$('now').textContent=s.title;current=s;draw();return blob}catch(e){$('status').textContent='That song file is no longer on this device.';return}}
$('status').textContent='Making audio…';
try{const buf=await render(s),d=buf.getChannelData(0),n=d.length/100|0;
peaks=Array.from({length:100},(_,i)=>{let x=0;for(let j=i*n;j<(i+1)*n;j+=20)x=Math.max(x,Math.abs(d[j]));return x});
const blob=wav(buf);URL.revokeObjectURL(url);url=URL.createObjectURL(blob);audio.src=url;$('now').textContent=s.title;current=s;draw();$('status').textContent='';return blob}
catch(e){$('status').textContent='Could not make the audio. Close other apps and try again.'}}
async function play(s){if(await load(s))audio.play().catch(()=>$('status').textContent='Ready. Tap play below.')}

function recent(){const R=$('recent');R.textContent=songs.length?'':'Your newest songs will show here.';
for(const x of songs.slice(0,3)){const c=document.createElement('button');c.className='idea';c.textContent=x.title;c.onclick=()=>play(x);R.append(c)}}
function list(){recent();const q=$('search').value.toLowerCase(),L=$('list');L.textContent='';
const shown=songs.filter(s=>(s.title+s.style+s.mood+s.prompt).toLowerCase().includes(q)).sort((a,b)=>!!b.fav-!!a.fav);
if(!shown.length)L.textContent=q?'No songs match that search.':'Describe a sound above to make your first song.';
for(const s of shown){const e=document.createElement('div');e.className='song';
e.innerHTML='<div class="row"><button class="art" aria-label="Play"></button><div><strong></strong><small></small></div></div><div class="acts"></div>';
e.querySelector('strong').textContent=s.title;e.querySelector('small').textContent=`${s.style}, ${s.mood.toLowerCase()}`;
const art=e.querySelector('.art'),h=s.seed%360;art.style.background=`conic-gradient(from ${h}deg,#9120cc,#1fe0e0,#14141c,#9120cc)`;art.onclick=()=>play(s);
const act=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;e.querySelector('.acts').append(b)};
act(s.fav?'★ Liked':'☆ Like',()=>{s.fav=!s.fav;save();list()});
act('Remix',()=>add({...s,seed:Date.now()%1e9,title:s.title+' (remix)',fav:false}));
act('Download',async()=>{const b=await load(s);if(!b)return;const a=document.createElement('a');a.href=url;a.download=s.title.replace(/[^\p{L}\p{N} ()-]/gu,'')+ext(b);a.click()});
act('Share',async()=>{const b=await load(s);if(!b)return;const f=new File([b],(s.title.replace(/[^\p{L}\p{N} ()-]/gu,'')||'song')+ext(b),{type:b.type});
if(!navigator.canShare?.({files:[f]})){$('status').textContent='Sharing is not available here. Use Download.';return}
const go=document.createElement('button');go.textContent='Send file';go.onclick=()=>{navigator.share({files:[f]}).catch(()=>{});go.remove()};e.querySelector('.acts').append(go)});
act('Delete',ev=>{const b=ev.target;if(b.textContent==='Delete'){b.textContent='Tap again to delete';return}songs=songs.filter(x=>x!==s);save();if(s.ai)idb('readwrite',o=>o.delete(s.seed)).catch(()=>{});list()});
if(s.words||s.lyrics){const d=document.createElement('details');d.innerHTML='<summary>Lyrics</summary><pre></pre>';d.querySelector('pre').textContent=s.words||s.lyrics;e.append(d)}
L.append(e)}}
let busy=false;
async function add(s){
if(!key()){s.ai=false;delete s.words;songs.unshift(s);save();list();play(s);return}
if(busy)return;busy=true;$('make').disabled=true;$('status').textContent='Generating your song. This can take a while, so keep VYBRA open.';
try{const blob=await generate(s);s.ai=true;
try{await idb('readwrite',o=>o.put(blob,s.seed));songs.unshift(s);save();list();await play(s);$('status').textContent='Song ready.'}
catch(e){URL.revokeObjectURL(url);url=URL.createObjectURL(blob);audio.src=url;$('status').textContent='Could not save the song. Play it below and save it now.'}}
catch(e){$('status').textContent='Generation failed: '+e.message}
busy=false;$('make').disabled=false}
function show(p){for(const x of ['home','explore','create','library','profile'])$(x).hidden=x!==p;
document.querySelectorAll('nav button').forEach(n=>n.dataset.go===p?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current'));
const u=$('name').value.trim();$('stats').textContent=`${u?u+', you have ':''}${songs.length} songs, ${songs.filter(x=>x.fav).length} liked`;scrollTo(0,0)}
document.querySelectorAll('[data-go]').forEach(n=>n.onclick=()=>show(n.dataset.go));
try{$('name').value=localStorage.vybraName||''}catch(e){}
$('name').onchange=()=>{try{localStorage.vybraName=$('name').value}catch(e){}show('profile')};
for(const [t,st,md] of [['Rainy night study beat','Lo-fi','Dreamy'],['Summer road trip anthem','Pop','Happy'],['Late drive through neon streets','Synthwave','Dreamy'],['Midnight warehouse dance','EDM','Dark'],['Missing someone far away','Pop','Sad'],['Slow breathing before sleep','Ambient','Dreamy']]){
const c=document.createElement('button');c.className='idea';c.textContent=`${t} (${st})`;
c.onclick=()=>{$('prompt').value=t;for(const [id,v] of [['styles',st],['moods',md]]){pick[id]=v;[...$(id).children].forEach(x=>x.setAttribute('aria-pressed',x.textContent===v))}show('create')};$('ideas').append(c)}
show('home');
function skip(n){if(!songs.length)return;const i=songs.indexOf(current);play(songs[(i+n+songs.length)%songs.length])}
$('prev').onclick=()=>skip(-1);$('next').onclick=()=>skip(1);
$('loop').onclick=()=>{audio.loop=!audio.loop;$('loop').textContent=audio.loop?'Repeat on':'Repeat off';$('loop').setAttribute('aria-pressed',audio.loop)};
$('write').onclick=()=>{if($('lyrics').value.trim()){$('status').textContent='Clear the lyrics box first to write new ones.';return}
const t=$('prompt').value.trim()||'tonight',r=a=>a[Math.random()*a.length|0];
$('lyrics').value=`Verse\n${r(['City lights are calling','I woke up to the echo','We were chasing shadows'])}\n${r(['and I can feel it moving','a little closer every time','with nothing left to lose'])}\n\nChorus\nOh, ${t}\n${r(['stay with me till morning','turn it up and let it go','we were made for this'])}`};
const match=(set,t,d)=>Object.keys(set).find(k=>new RegExp(set[k].words,'i').test(t))||d;
$('make').onclick=()=>{const p=$('prompt').value.trim(),seed=Date.now()%1e9;
add({prompt:p,seed,style:pick.styles||match(STYLES,p,'Pop'),mood:pick.moods||match(MOODS,p,'Happy'),title:$('title').value.trim()||p.split(/\s+/).slice(0,5).join(' ')||'Untitled',lyrics:$('lyrics').value.trim(),long:$('long').checked,inst:$('inst').checked})};
$('search').oninput=list;list();
let prompt_;addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e});
$('install').onclick=()=>{if(prompt_){prompt_.prompt();prompt_=null}else $('status').textContent='On iPhone: in Safari, tap Share, then Add to Home Screen. On Android: open the Chrome menu, then Install app.'};
if(matchMedia('(display-mode: standalone)').matches)$('install').hidden=true;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
