import {CONFIG,auraLabel} from './core/config.js';
import {Game,Timeline} from './core/game.js';
import {QUESTIONS} from './data/questions.js';
import {MEMES} from './data/memes.js';
import {Stage} from './scene/scene.js';
import {AudioManager} from './audio/audio.js';
import {ResultVideo} from './result/video.js';

const $=id=>document.getElementById(id);
const audio=new AudioManager();
const timeline=new Timeline();

let stage,video,game;
let screen='lobby',ready=false,paused=false,hold=false;
let reactionAt=0,runMs=0,toastTimer;
let last=performance.now(),reactionDuration=CONFIG.reactionMs;
let freezeUntil=0,lastScene=0;
let answerLocked=false; // prevents double-clicks during answer sequence
let isScorecardActive=false; // strict guard: no gameplay can run while scorecard is shown

const panels=['lobby','intro','battle','reaction','ending','results'];

function show(name){
  screen=name;
  document.body.dataset.screen=name;
  panels.forEach(id=>$(id).hidden=id!==name);
  $('hud').hidden=['lobby','results'].includes(name);
  $('pause').hidden=['lobby','results'].includes(name);
  if(name==='battle')$('battle').scrollTop=0;
}

function toast(t){
  $('toast').textContent=t;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4000);
}

function animate(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}

function hud(delta=0){
  $('player-name').textContent=game.name.toUpperCase();
  $('aura-number').textContent=auraLabel(game.aura);
  $('aura-fill').style.width=Math.min(100,game.aura/CONFIG.winAura*100)+'%';
  const bar=$('aura-fill').parentElement;
  bar.setAttribute('aria-valuenow',Math.min(999,game.aura));
  bar.setAttribute('aria-valuetext',game.aura+' Aura');
  if(delta){
    $('aura-delta').textContent=(delta>0?'+':'')+delta;
    $('aura-delta').style.color=delta>0?'#f4ca70':'#ff859b';
    animate($('aura-number'),'aura-pop');
  } else {
    $('aura-delta').textContent='';
  }
}

function bossAura(n){
  $('boss-aura').textContent=auraLabel(n);
  $('boss-fill').style.width=Math.min(100,n/999*100)+'%';
  $('boss-fill').parentElement.setAttribute('aria-valuenow',Math.min(999,n));
}

// ─────────────────────────────────────────────────────────────────────────────
// START — first user interaction; unlocks audio, begins intro
// ─────────────────────────────────────────────────────────────────────────────
async function start(name){
  if(!ready)return;
  isScorecardActive=false;        // ← reset scorecard guard
  timeline.clear();
  freezeUntil=0;
  answerLocked=false;
  video?.cancel();
  audio.stopEverything();         // ← aborts any in-flight sequence + speech
  paused=false;
  hold=false;
  runMs=0;
  game=new Game(name);
  try{localStorage.setItem('sheru-founder',game.name);}catch{}
  hud();
  bossAura(0);
  show('intro');
  stage.setMode('intro');
  await audio.unlock();
  // preload Sheru entry + depression upfront; question audio loads per-question
  await audio.preloadSheru();
  await audio.preloadDepression();
  audio.playSheru();
  // preload legacy meme audio (control uday, beta na ho payega, etc.)
  audio.preload(Object.values(MEMES).map(m=>m.audio).filter(Boolean));
  $('intro-line').textContent=`1 question for you, ${game.name}... your question is:`;
  timeline.after(CONFIG.introMs,begin);
}

function begin(){
  if(screen!=='intro')return;
  timeline.queue=[];
  audio.stopAll();
  game.begin();
  bossAura(999);
  question();
}

// ─────────────────────────────────────────────────────────────────────────────
// QUESTION — render question screen + play ask audio + wire hover
// ─────────────────────────────────────────────────────────────────────────────
function question(){
  if(game.ending)return ending();
  answerLocked=false;
  stage.setMode('question');
  show('battle');
  hold=false;
  const q=QUESTIONS[game.index];

  $('round-label').textContent=`ROUND ${String(q.id).padStart(2,'0')} / 05`;
  $('round-dots').replaceChildren(...QUESTIONS.map((_,i)=>{
    const el=document.createElement('i');
    if(i<=game.index)el.className='done';
    return el;
  }));
  $('question-title').textContent=q.title;
  $('question-text').textContent=q.text;

  // Build answer buttons — click only, NO hover audio
  $('choices').replaceChildren(...q.options.map(o=>{
    const b=document.createElement('button');
    b.className='choice';
    b.dataset.option=o.id;
    b.setAttribute('aria-label',o.id+'. '+o.text);

    const letter=document.createElement('span');
    letter.className='letter';
    letter.textContent=o.id;
    const text=document.createElement('span');
    text.textContent=o.text;
    b.append(letter,text);

    // Click is the ONLY trigger — no mouseenter/mouseleave/hover audio
    b.onclick=()=>answer(o.id);
    return b;
  }));

  animate($('battle'),'reveal');

  // Play question ask audio (preload next question's audio silently in parallel)
  audio.playQuestion(q.id);
  if(game.index+1 < QUESTIONS.length){
    audio.preloadQuestionAudio(QUESTIONS[game.index+1].id);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ANSWER — full sequence: meme hold → roast → advance
// ─────────────────────────────────────────────────────────────────────────────
function answer(id){
  if(paused||screen!=='battle'||answerLocked||isScorecardActive)return;
  const event=game.answer(id);
  if(!event)return;

  answerLocked=true; // lock immediately on click — no further clicks possible

  // Disable all choice buttons instantly
  [...$('choices').children].forEach(b=>b.disabled=true);
  hud(event.delta);

  const meme=MEMES[event.question+id];
  stage.react(meme?.effect||event.kind, event.kind);
  if(event.kind==='cringe')animate($('flash'),'flash-hit');
  if(meme?.effect==='ashneer'){stage.update(0);freezeUntil=timeline.time+500;}

  // ── VICTORY: play reaction audio then go straight to ending ─────
  if(game.ending==='victory'){
    audio.stopAll();
    if(event.dialogue)toast(event.dialogue);
    audio.play('q'+event.question+'-'+id.toLowerCase()+'.mp3');
    ending();
    return;
  }

  // ── Show reaction screen immediately so text is visible ─────────
  show('reaction');
  $('reaction-kind').textContent=`${event.kind==='savage'?'TAGRA ANSWER':event.kind==='safe'?'ZINDA BACH GAYE':'AURA DAMAGE'}  /  ${event.delta>0?'+':''}${event.delta} AURA`;
  $('meme-title').textContent=meme?.label||(event.kind==='savage'?'ISKO BOLTE HAIN DHANDHA!':'JIGRA THEEK HAI.');
  $('meme-source').textContent=meme?.source||'Sheru Bhai approves. Mostly.';
  $('dialogue').textContent=event.dialogue;
  $('hold').textContent='Hold to read';
  $('next').textContent=game.ending?'See your fate':'Next question';
  hold=false;
  reactionAt=timeline.time;
  reactionDuration=Math.max(CONFIG.reactionMs, 3000);
  animate($('reaction'),'reveal');

  // ── Full sequence: meme onended → roast onended → 2s → next ─────
  // NO fallback timer — only the audio sequence drives advancement.
  audio.playAnswerSequence(
    meme?.audio || null,
    meme?.fallback || (event.kind==='cringe'?'thud':'good'),
    event.question,
    id,
    ()=>{ if(screen==='reaction'&&!hold) advance(); }
  );
}

function advance(){
  if(screen!=='reaction'||paused||isScorecardActive)return;
  timeline.queue=[];
  hold=false;
  if(game.ending)ending();
  else{game.next();question();}
}

// ─────────────────────────────────────────────────────────────────────────────
// ENDING
// ─────────────────────────────────────────────────────────────────────────────
function ending(){
  if(screen==='ending'||screen==='results')return;
  timeline.queue=[];
  hold=false;
  const win=game.ending==='victory';
  show('ending');
  stage.setMode(game.ending);
  audio.stopAll();
  $('ending').classList.toggle('defeat',!win);
  $('ending-kicker').textContent=win?'999+ AURA. RESPECTFULLY, MOVE.':'';
  $('ending-title').textContent=win?'BOSS KO BOSS MIL GAYA!':'DEPRESSION';
  $('ending-line').textContent=win?'Aap wahan nahi, yahan aaiye.':'';
  if(win){
    // Victory: sfx + burst, advance after fixed timer
    audio.sfx('victory');
    stage.burst(0xf4ca70,44);
    timeline.after(CONFIG.endingMs,results);
  } else {
    // Defeat: play depression audio — slide stays until audio ends
    audio.playDepression(()=>{if(screen==='ending')results();});
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// RESULTS
// ─────────────────────────────────────────────────────────────────────────────
function results(){
  // ── Strict scorecard guard: kill ALL gameplay immediately ───────
  isScorecardActive=true;
  timeline.clear();               // wipe every queued timer
  answerLocked=true;              // no more answer clicks
  audio.stopEverything();         // abort sequence + voice + speech synthesis
  try { window.speechSynthesis?.cancel(); } catch {}

  show('results');
  const r=game.snapshot(),win=r.ending==='victory';
  video.setResult(r);
  stage.update(0);
  $('stage-still').src=stage.canvas.toDataURL('image/png');
  $('result-badge').textContent=win?'CASE 02 / THE NEW CHAIRMAN':'CASE 01 / A VERY PUBLIC REJECTION';
  $('result-heading').textContent=win?'BOSS KO BOSS MIL GAYA!':'FUNDING GAYI. CONFIDENCE BACH GAYA.';
  $('result-description').textContent=win?'Sheru left the chair. You kept the company. That\'s what we call founder energy.':'The valuation was fictional. The Aura damage was very real. There\'s always another pitch.';
  $('card-name').textContent=r.name;
  $('final-aura').textContent=auraLabel(r.aura);
  $('raw-aura').textContent=r.aura+' points';
  $('founder-title').textContent=r.title;
  $('backup-video').href='/assets/backup/'+r.ending+'.mp4';
  $('backup-video').download='the-sheru-show-generic-'+r.ending+'.mp4';
  $('download-video').hidden=true;
  $('reel-preview').hidden=true;
  $('reel-preview').removeAttribute('src');
  $('share-controls').hidden=true;
  $('export-video').hidden=false;
  $('export-video').disabled=false;
  $('export-video').textContent='Create 30-second reel';
  $('export-progress').hidden=true;
  $('export-status').textContent='30s · 1080 × 1920 · Scorecard video';
  $('export-video').disabled=!video.supported();
  if(!video.supported())$('export-status').textContent='Video export unsupported. Save PNG or use backup reel.';
  // Auto-start generating the 30s reel
  setTimeout(()=>{if(screen==='results'&&video.supported())exportReel();},400);
}

async function exportReel(){
  if(video.recording)return;
  $('export-video').disabled=true;
  $('replay').disabled=true;
  $('download-png').disabled=true;
  $('export-progress').hidden=false;
  $('share-controls').hidden=true;
  $('export-status').textContent='Recording your 30s reel… keep this tab open.';
  try{
    const r=await video.generate30(p=>{
      $('export-progress').value=p;
      $('export-video').textContent=`Creating reel… ${Math.round(p*100)}%`;
    });
    $('download-video').href=r.url;
    $('download-video').download=video.filename(r.ext);
    $('download-video').textContent=`⬇ Download 30s reel (${r.ext.toUpperCase()})`;
    $('download-video').hidden=false;
    $('reel-preview').src=r.url;
    $('reel-preview').hidden=false;
    $('share-controls').hidden=false;
    $('export-status').textContent=`30s reel ready · ${(r.blob.size/1e6).toFixed(1)} MB`;
    $('export-video').textContent='Recreate reel';
  }catch(e){
    $('export-status').textContent=e.message;
    $('export-video').textContent='Retry reel';
  }finally{
    $('export-video').disabled=false;
    $('replay').disabled=false;
    $('download-png').disabled=false;
    $('export-progress').hidden=true;
  }
}

function setPause(value){
  if(screen==='lobby'||screen==='results')return;
  paused=value;
  timeline.paused=value;
  if(value){audio.pause();if(!$('pause-dialog').open)$('pause-dialog').showModal();}
  else{audio.resume();$('pause-dialog').close();last=performance.now();}
}

function lobby(){
  timeline.clear();
  isScorecardActive=false;
  audio.stopEverything();
  video?.cancel();
  paused=false;
  hold=false;
  answerLocked=false;
  game=null;
  $('pause-dialog').close();
  show('lobby');
  stage.setMode('lobby');
}

// ─────────────────────────────────────────────────────────────────────────────
// Event bindings
// ─────────────────────────────────────────────────────────────────────────────
$('start-form').onsubmit=e=>{e.preventDefault();start($('founder-name').value);};
$('skip-intro').onclick=begin;
$('next').onclick=advance;
$('hold').onclick=()=>{
  hold=!hold;
  $('hold').textContent=hold?'Resume reaction':'Hold to read';
  if(!hold){
    reactionAt=timeline.time;
    timeline.after(reactionDuration,()=>{if(screen==='reaction'&&!hold)advance();});
  }
};
$('sound').onclick=()=>{
  audio.mute(!audio.muted);
  $('sound').textContent=audio.muted?'Sound off':'Sound on';
  $('sound').setAttribute('aria-pressed',String(audio.muted));
};
$('pause').onclick=()=>setPause(true);
$('resume').onclick=()=>setPause(false);
$('quit').onclick=lobby;
$('pause-dialog').addEventListener('cancel',e=>{e.preventDefault();setPause(false);});
$('replay').onclick=()=>start(game.name);
$('export-video').onclick=exportReel;
$('download-png').onclick=async()=>{
  try{video.download(await video.png(),video.filename('png'));toast('PNG result card saved.');}
  catch(e){toast(e.message);}
};
$('share-scorecard').onclick=()=>{
  const hidden=$('share-controls').hidden;
  $('share-controls').hidden=!hidden;
  $('share-scorecard').textContent=hidden?'▲ Hide share options':'Share Your Score Card';
};
$('share-linkedin').onclick=async()=>{
  $('share-linkedin').disabled=true;
  try{toast(await video.shareTo('linkedin'));}
  catch(e){if(e.name!=='AbortError')toast(e.message);}
  finally{$('share-linkedin').disabled=false;}
};
$('share-instagram').onclick=async()=>{
  $('share-instagram').disabled=true;
  try{toast(await video.shareTo('instagram'));}
  catch(e){if(e.name!=='AbortError')toast(e.message);}
  finally{$('share-instagram').disabled=false;}
};

let helpWasPaused=false;
$('help').onclick=()=>{
  helpWasPaused=paused;
  if(!['lobby','results'].includes(screen)){paused=true;timeline.paused=true;audio.pause();}
  $('help-dialog').showModal();
};
$('help-dialog').addEventListener('close',()=>{
  if(!helpWasPaused){paused=false;timeline.paused=false;audio.resume();last=performance.now();}
});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

$('review').onclick=()=>{
  $('review-list').replaceChildren(...game.history.map(e=>{
    const el=document.createElement('article');
    el.className='review-item';
    const h=document.createElement('h3');
    h.textContent=`Q${e.question} · ${e.delta>0?'+':''}${e.delta} Aura · ${e.aura} total`;
    const p=document.createElement('p');
    p.textContent=`${e.option}. ${e.text}`;
    const b=document.createElement('blockquote');
    b.textContent=e.dialogue||'Aap wahan nahi, yahan aaiye.';
    el.append(h,p,b);
    return el;
  }));
  $('review-dialog').showModal();
};

window.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='Escape'){
    if($('help-dialog').open||$('review-dialog').open)return;
    e.preventDefault();setPause(!paused);return;
  }
  if(document.querySelector('dialog[open]')||paused)return;
  if(/^[1-4]$/.test(e.key)){e.preventDefault();answer('ABCD'[Number(e.key)-1]);}
  if(e.code==='Space'&&!['BUTTON','A'].includes(document.activeElement.tagName)){
    e.preventDefault();
    if(screen==='intro')begin();else advance();
  }
});

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!['lobby','results'].includes(screen))setPause(true);
});
$('retry-load').onclick=()=>location.reload();

// ─────────────────────────────────────────────────────────────────────────────
// RAF loop
// ─────────────────────────────────────────────────────────────────────────────
function frame(now){
  const dt=Math.min(70,now-last);
  last=now;
  if(!paused&&!isScorecardActive){
    timeline.tick(dt);
    if(game&&!['lobby','results'].includes(screen))runMs+=dt;
    if(!video?.recording&&timeline.time>=freezeUntil&&(!stage?.mobile||now-lastScene>=32)){
      stage?.update(Math.min(70,now-lastScene)/1000);
      lastScene=now;
    }
    if(screen==='intro')bossAura(Math.floor(Math.min(999,stage.elapsed/5.3*999)));
    if(screen==='reaction')$('reaction-progress').style.width=(hold?100:Math.min(100,(timeline.time-reactionAt)/reactionDuration*100))+'%';
    if(screen==='battle'){
      const s=Math.floor(runMs/1000);
      $('run-time').textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    }
  } else if(isScorecardActive&&!video?.recording){
    // Keep 3D stage rendering for the scorecard screenshot — but nothing else
    stage?.update(0);
  }
  requestAnimationFrame(frame);
}

// ─────────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────────
try{
  try{$('founder-name').value=localStorage.getItem('sheru-founder')||'';}catch{}
  stage=new Stage($('world'));
  await stage.init();
  video=new ResultVideo(stage,audio);
  ready=true;
  $('loading').hidden=true;
  $('start').disabled=false;
  $('start').textContent='Enter the showdown';
  requestAnimationFrame(frame);
}catch(e){
  console.error(e);
  $('load-message').textContent='The 3D stage could not load. Enable WebGL and reload. '+e.message;
  $('retry-load').hidden=false;
}
