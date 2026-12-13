import {CONFIG,auraLabel} from '../core/config.js';

export function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=10){
  const words=String(text).split(/\s+/);let line='',lines=[];
  for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>maxWidth&&line){lines.push(line);line=word;}else line=next;}
  if(line)lines.push(line);
  lines.slice(0,maxLines).forEach((l,i)=>ctx.fillText(l,x,y+i*lineHeight));
  return lines.length*lineHeight;
}

// ─────────────────────────────────────────────────────────────────────────────
// ResultVideo
// ─────────────────────────────────────────────────────────────────────────────
export class ResultVideo {
  constructor(stage,audio){
    this.stage=stage;
    this.audio=audio;
    this.canvas=document.createElement('canvas');
    this.canvas.width=1080;
    this.canvas.height=1920;
    this.ctx=this.canvas.getContext('2d');
    this.recording=false;
    this.blob=null;    // most recent completed blob (12s or 30s)
    this.blob30=null;  // 30s blob specifically
    this.url=null;
    this.url30=null;
    this.result=null;
  }

  setResult(result){
    this.cancel();
    this.result=result;
    this.blob=null;
    this.blob30=null;
    if(this.url)URL.revokeObjectURL(this.url);
    if(this.url30)URL.revokeObjectURL(this.url30);
    this.url=null;
    this.url30=null;
    this.draw(6);
  }

  // ── existing 12-second draw (unchanged) ────────────────────────
  draw(t,card=false){
    const x=this.ctx,w=1080,h=1920,r=this.result;
    if(!r)return;
    const win=r.ending==='victory';
    x.fillStyle='#21162e';x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,0,w,h);
    g.addColorStop(0,win?'#6a3d4f':'#4b314b');g.addColorStop(1,'#130e20');
    x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='#f4ca7055';x.lineWidth=3;x.strokeRect(48,48,w-96,h-96);
    x.textAlign='left';x.fillStyle='#f4ca70';x.font='bold 33px Arial';x.fillText('THE SHERU SHOW',86,125);
    x.font='22px Arial';x.fillStyle='#d5bcd0';x.fillText('FOUNDER VS. SHERU  /  THE AURA RECEIPT',86,175);
    const source=this.stage.canvas;
    const restore=this.stage.renderReplay(r,card?5:t);
    const zoom=1+Math.max(0,2-t)*.08;
    x.save();x.beginPath();x.rect(70,225,940,650);x.clip();
    const ratio=source.width/source.height;let dw=940*zoom,dh=dw/ratio;
    if(dh<650){dh=650*zoom;dw=dh*ratio;}
    x.drawImage(source,540-dw/2,550-dh/2,dw,dh);x.restore();restore();
    const fade=x.createLinearGradient(0,650,0,900);
    fade.addColorStop(0,'#21162e00');fade.addColorStop(1,'#21162e');
    x.fillStyle=fade;x.fillRect(70,650,940,250);
    x.textAlign='center';
    if(!win&&t<2&&!card){
      x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';
      x.font='bold 85px Georgia';x.fillText('DEPRESSION',540,960);
      if(t<.35){x.fillStyle='#ba3c5c';x.fillRect(0,620+(t*2000)%500,w,15);}return;
    }
    const title=card||t>=4?(win?'BOSS KO BOSS\nMIL GAYA!':'SHERU BHAI KA\nNEXT INTERN'):(win?(t<2?'THE CHAIRMAN\nHAS A CHALLENGER.':'AAP WAHAN NAHI,\nYAHAN AAIYE.'):'FUNDING GAYI.\nCONFIDENCE BACH GAYA.');
    x.save();const pulse=card?1:1+.025*Math.sin(t*4);x.translate(540,950);x.scale(pulse,pulse);
    x.fillStyle=win?'#f4ca70':'#fff4e2';x.font='900 88px Impact, Arial, sans-serif';
    title.split('\n').forEach((l,i)=>x.fillText(l,0,i*100,920));x.restore();
    x.fillStyle='#fff4e2';x.font='bold 40px Arial';x.fillText(r.name.toUpperCase(),540,1150,900);
    x.font='900 190px Impact, Arial, sans-serif';x.fillStyle='#f4ca70';x.fillText(auraLabel(r.aura),540,1360);
    x.font='bold 29px Arial';x.fillStyle='#d8bfd1';x.fillText('FINAL AURA  ·  '+r.aura+' POINTS',540,1415);
    if(card||t>=7){
      x.fillStyle='#fff4e2';x.font='bold 43px Arial';wrapText(x,r.title.toUpperCase(),540,1530,900,52,2);
      x.font='29px Arial';x.fillStyle='#d8bfd1';wrapText(x,win?'Bought the room. Kept the company.':'Pitch deck ready. Dhandha pending.',540,1630,880,43,2);
    }
    if(card||t>=9){
      x.fillStyle='#e52e49';x.fillRect(80,1735,920,92);x.fillStyle='#fff4e2';x.font='bold 30px Arial';
      x.fillText(win?'Can your co-founder survive Sheru Bhai?':'Retry & beat Sheru Bhai!',540,1793,850);
    } else {
      x.fillStyle='#b296af';x.font='25px Arial';x.fillText('THE SHOW IS YOURS.',540,1800);
    }
  }

  // ── 30-second canvas draw ───────────────────────────────────────
  // t = 0..30
  // Segment 1 (0–6s):   Aura reveal + branding
  // Segment 2 (6–18s):  Sheru's best roast line
  // Segment 3 (18–30s): Fate — depression OR pair pad gaye
  draw30(t) {
    const x=this.ctx,w=1080,h=1920,r=this.result;
    if(!r)return;
    const win=r.ending==='victory';

    // ── pick best roast from history ────────────────────────────
    const roast=this._bestRoast();

    // ── background gradient ─────────────────────────────────────
    x.fillStyle='#17101f';x.fillRect(0,0,w,h);

    if(t<6){
      // ── SEGMENT 1: Aura reveal ──────────────────────────────
      const prog=Math.min(1,t/5);
      const bg=x.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,win?'#5c2f47':'#3a2545');bg.addColorStop(1,'#130e20');
      x.fillStyle=bg;x.fillRect(0,0,w,h);

      // border pulse
      x.strokeStyle=`rgba(244,202,112,${0.3+0.3*Math.sin(t*3)})`;
      x.lineWidth=4;x.strokeRect(48,48,w-96,h-96);

      // branding
      x.textAlign='center';
      x.fillStyle='#f4ca70';x.font='900 44px Impact,Arial';x.fillText('THE SHERU SHOW',540,160);
      x.fillStyle='#c6b1c6';x.font='22px Arial';x.fillText('JAMMIE PRESENTS  ·  BEAT THE SCROLL',540,210);

      // aura number count-up
      const displayAura=Math.round(r.aura*prog);
      x.fillStyle=win?'#f4ca70':'#ff859b';
      x.font='900 260px Impact,Arial';x.fillText(auraLabel(displayAura),540,700);
      x.fillStyle='#fff4e2';x.font='bold 36px Arial';x.fillText('AURA POINTS',540,760);

      // founder name
      const nameAlpha=Math.min(1,(t-1)*1.5);
      if(nameAlpha>0){
        x.globalAlpha=nameAlpha;
        x.fillStyle='#fff4e2';x.font='900 68px Impact,Arial';x.fillText(r.name.toUpperCase(),540,900,900);
        x.fillStyle='#c6b1c6';x.font='28px Arial';x.fillText(r.title,540,960,880);
        x.globalAlpha=1;
      }

      // Jammie tag
      const tagAlpha=Math.min(1,(t-3)*2);
      if(tagAlpha>0){
        x.globalAlpha=tagAlpha;
        x.fillStyle='#1a6b3c';x.fillRect(290,1050,500,70);
        x.fillStyle='#fff';x.font='bold 28px Arial';x.fillText('🚀 Whitelist at jammie.ai',540,1093);
        x.globalAlpha=1;
      }

    } else if(t<18){
      // ── SEGMENT 2: Sheru's roast ────────────────────────────
      const seg=(t-6)/12; // 0→1 over 12s

      // dark dramatic bg
      const bg=x.createLinearGradient(0,0,0,h);
      bg.addColorStop(0,'#2a0d1a');bg.addColorStop(1,'#0d0812');
      x.fillStyle=bg;x.fillRect(0,0,w,h);

      // red spotlight beam
      x.save();
      const beamAlpha=0.08+0.04*Math.sin(t*2);
      const beamGrad=x.createRadialGradient(540,0,100,540,0,1100);
      beamGrad.addColorStop(0,`rgba(229,46,73,${beamAlpha})`);
      beamGrad.addColorStop(1,'rgba(229,46,73,0)');
      x.fillStyle=beamGrad;x.fillRect(0,0,w,h);x.restore();

      // "SHERU BHAI ROAST" label
      x.textAlign='center';
      x.fillStyle='#e52e49';x.font='900 38px Impact,Arial';
      x.fillText('💬 SHERU BHAI KA ROAST',540,180);

      // quote marks
      const quoteAlpha=Math.min(1,seg*4);
      x.globalAlpha=quoteAlpha*0.15;
      x.fillStyle='#f4ca70';x.font='900 400px Georgia';x.fillText('"',200,700);
      x.globalAlpha=1;

      // roast text — reveal word by word
      x.fillStyle='#fff4e2';
      const words=roast.text.split(' ');
      const revealCount=Math.max(1,Math.round(words.length*Math.min(1,seg*2.5)));
      const partial=words.slice(0,revealCount).join(' ');
      x.font='bold 52px Arial';
      this._wrapCentered(x,partial,540,420,940,68,12);

      // source tag
      if(seg>0.4){
        const srcAlpha=Math.min(1,(seg-0.4)*3);
        x.globalAlpha=srcAlpha;
        x.fillStyle='#f4ca70';x.font='bold 28px Arial';
        x.fillText('— Sheru Bhai, to '+r.name,540,1200,900);
        x.globalAlpha=1;
      }

      // aura badge bottom
      if(seg>0.6){
        const badgeAlpha=Math.min(1,(seg-0.6)*4);
        x.globalAlpha=badgeAlpha;
        x.fillStyle='#2d1b38';x.fillRect(240,1300,600,120);
        x.strokeStyle='#f4ca7066';x.lineWidth=2;x.strokeRect(240,1300,600,120);
        x.fillStyle='#f4ca70';x.font='900 70px Impact,Arial';x.textAlign='center';
        x.fillText(auraLabel(r.aura)+' AURA',540,1385);
        x.globalAlpha=1;
      }

    } else {
      // ── SEGMENT 3: Fate ─────────────────────────────────────
      const seg=(t-18)/12; // 0→1 over 12s

      if(!win){
        // DEPRESSION fate
        const flicker=Math.sin(t*17)*0.04;
        x.fillStyle=`rgb(${Math.round(flicker*20)},0,${Math.round(flicker*10)})`;
        x.fillRect(0,0,w,h);

        // scanlines
        for(let y=0;y<h;y+=4){
          x.fillStyle='rgba(0,0,0,0.25)';x.fillRect(0,y,w,2);
        }

        const textAlpha=Math.min(1,seg*3);
        x.globalAlpha=textAlpha;
        x.textAlign='center';
        x.fillStyle='#ffffff';x.font='900 160px Georgia';
        x.fillText('DEPRESSION',540,780);
        x.font='bold 40px Arial';x.fillStyle='#aaaaaa';
        x.fillText('Funding gone. Dreams pending.',540,880,900);

        if(seg>0.3){
          x.fillStyle='#444';x.font='bold 32px Arial';
          x.fillText('Aura: '+r.aura+' points',540,980);
        }
        if(seg>0.6){
          x.fillStyle='#1a6b3c';x.fillRect(290,1100,500,70);
          x.fillStyle='#fff';x.font='bold 26px Arial';
          x.fillText('Try again at jammie.ai',540,1143);
        }
        x.globalAlpha=1;

        // red glitch bars
        if(Math.random()<0.08){
          x.fillStyle=`rgba(229,46,73,${Math.random()*0.4})`;
          x.fillRect(0,Math.random()*h,w,Math.random()*8+2);
        }

      } else {
        // PAIR PAD GAYE fate
        const bg=x.createLinearGradient(0,0,w,h);
        bg.addColorStop(0,'#4a2c1a');bg.addColorStop(0.5,'#2a1f10');bg.addColorStop(1,'#130e20');
        x.fillStyle=bg;x.fillRect(0,0,w,h);

        // golden particle rain
        for(let i=0;i<40;i++){
          const px=((i*137+t*60)%w);
          const py=((i*83+t*80)%h);
          x.fillStyle=`rgba(244,202,112,${0.3+0.3*Math.sin(i+t*3)})`;
          x.beginPath();x.arc(px,py,2+Math.sin(i)*2,0,Math.PI*2);x.fill();
        }

        x.textAlign='center';
        const appear=Math.min(1,seg*2.5);
        x.globalAlpha=appear;

        // "PAIR PAD GAYE" title
        x.fillStyle='#f4ca70';x.font='900 100px Impact,Arial';
        x.fillText('SHERU BHAI',540,300);
        x.font='900 80px Impact,Arial';x.fillStyle='#fff4e2';
        x.fillText('PAIR PAD GAYE 🙇',540,400);

        x.fillStyle='#c6b1c6';x.font='28px Arial';
        x.fillText(r.name+' ne Sheru ko jeet liya.',540,480,900);

        // giant aura
        x.fillStyle='#f4ca70';x.font='900 220px Impact,Arial';
        x.fillText(auraLabel(r.aura),540,780);
        x.fillStyle='#fff4e2';x.font='bold 36px Arial';x.fillText('FINAL AURA',540,840);

        if(seg>0.4){
          x.fillStyle='#f4ca70';x.font='bold 40px Arial';
          x.fillText('Aap wahan nahi, yahan aaiye.',540,960,900);
        }

        if(seg>0.65){
          x.fillStyle='#1a6b3c';x.fillRect(240,1050,600,80);
          x.fillStyle='#fff';x.font='bold 28px Arial';
          x.fillText('🚀 Whitelist at jammie.ai',540,1100);
        }
        x.globalAlpha=1;

        // confetti burst
        if(seg>0.5){
          const confAlpha=Math.min(1,(seg-0.5)*3)*0.7;
          for(let i=0;i<60;i++){
            const cx=540+Math.sin(i*0.9+t)*350*(seg-0.5)*2;
            const cy=600+Math.cos(i*1.1+t)*200*(seg-0.5)*2;
            const cols=['#f4ca70','#e52e49','#fff4e2','#da6bf5','#78bd9c'];
            x.fillStyle=cols[i%cols.length];
            x.globalAlpha=confAlpha;
            x.beginPath();x.arc(cx,cy,5,0,Math.PI*2);x.fill();
          }
          x.globalAlpha=1;
        }
      }
    }

    // ── watermark bottom ────────────────────────────────────────
    x.textAlign='center';x.fillStyle='rgba(198,177,198,0.5)';x.font='20px Arial';
    x.fillText('THE SHERU SHOW  ·  jammie.ai',540,1870);
  }

  // helper: centred multi-line text
  _wrapCentered(ctx,text,x,y,maxW,lineH,maxL=10){
    const words=String(text).split(/\s+/);let line='',lines=[];
    for(const w of words){const n=line?line+' '+w:w;if(ctx.measureText(n).width>maxW&&line){lines.push(line);line=w;}else line=n;}
    if(line)lines.push(line);
    const slice=lines.slice(0,maxL);
    const totalH=(slice.length-1)*lineH;
    slice.forEach((l,i)=>ctx.fillText(l,x,y-totalH/2+i*lineH,maxW));
  }

  // pick the most memorable roast from game history
  _bestRoast(){
    if(!this.result?.history?.length) return {text:'Aap wahan nahi, yahan aaiye.',q:1};
    // prefer cringe answers (they have the longest roasts)
    const cringe=this.result.history.filter(e=>e.kind==='cringe');
    const pool=cringe.length?cringe:this.result.history;
    // pick longest dialogue
    const best=pool.reduce((a,b)=>(b.dialogue||'').length>(a.dialogue||'').length?b:a);
    return {text:best.dialogue||'Ye sab doglapan hai.',q:best.question,option:best.option};
  }

  // ── PNG export ─────────────────────────────────────────────────
  async png(){
    this.draw(9,true);
    return new Promise((resolve,reject)=>
      this.canvas.toBlob(b=>b?resolve(b):reject(Error('Could not export PNG')),'image/png')
    );
  }

  supported(){return !!(window.MediaRecorder&&this.canvas.captureStream);}

  // ── existing 12s generate (unchanged) ─────────────────────────
  async generate(onProgress=()=>{}){
    if(this.recording)throw Error('A reel is already recording.');
    if(!this.supported())throw Error('Video export is unavailable here. Save your PNG or use the backup video.');
    if(document.hidden)throw Error('Keep this tab visible while the reel records.');
    const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'];
    const mime=types.find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime)throw Error('No compatible video encoder. Save your PNG or use the backup video.');
    await this.audio.unlock();
    this.recording=true;
    this.audio.stopAll();
    this.audio.sfx(this.result.ending==='victory'?'victory':'sad');
    this.draw(0);
    const stream=this.canvas.captureStream(30);
    const audioTrack=this.audio.destination?.stream.getAudioTracks()[0];
    if(audioTrack)stream.addTrack(audioTrack.clone());
    let recorder;
    try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6500000,audioBitsPerSecond:128000});}
    catch(e){stream.getTracks().forEach(t=>t.stop());this.recording=false;throw e;}
    this.recorder=recorder;
    const chunks=[];this.aborted=false;
    return new Promise((resolve,reject)=>{
      let raf,start;
      const cleanup=()=>{cancelAnimationFrame(raf);stream.getTracks().forEach(t=>t.stop());document.removeEventListener('visibilitychange',hide);this.recording=false;this.recorder=null;this.stage.update(0);};
      const hide=()=>{if(document.hidden)this.cancel();};
      document.addEventListener('visibilitychange',hide);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=e=>{cleanup();reject(e.error||Error('Recording failed'));};
      recorder.onstop=()=>{cleanup();if(this.aborted){reject(Error('Recording cancelled.'));return;}this.blob=new Blob(chunks,{type:mime});if(!this.blob.size){reject(Error('Empty video.'));return;}if(this.url)URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(this.blob);onProgress(1);resolve({blob:this.blob,url:this.url,ext:mime.includes('mp4')?'mp4':'webm'});};
      recorder.start(250);start=performance.now();
      const tick=ms=>{if(!this.recording)return;const t=(ms-start)/1000;this.draw(Math.min(CONFIG.videoSeconds,t));onProgress(Math.min(1,t/CONFIG.videoSeconds));if(t>=CONFIG.videoSeconds){if(recorder.state!=='inactive')recorder.stop();}else raf=requestAnimationFrame(tick);};
      raf=requestAnimationFrame(tick);
    });
  }

  // ── NEW: 30-second scorecard generate ─────────────────────────
  async generate30(onProgress=()=>{}){
    if(this.recording)throw Error('A reel is already recording.');
    if(!this.supported())throw Error('Video export unavailable. Save PNG instead.');
    if(document.hidden)throw Error('Keep this tab visible while recording.');

    const DURATION=30;
    const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'];
    const mime=types.find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime)throw Error('No compatible video encoder.');

    await this.audio.unlock();
    this.recording=true;
    this.audio.stopAll();

    // Schedule audio segments to match video timeline
    this._scheduleAudio30();

    this.draw30(0);
    const stream=this.canvas.captureStream(30);
    const audioTrack=this.audio.destination?.stream.getAudioTracks()[0];
    if(audioTrack)stream.addTrack(audioTrack.clone());

    let recorder;
    try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000,audioBitsPerSecond:192000});}
    catch(e){stream.getTracks().forEach(t=>t.stop());this.recording=false;throw e;}
    this.recorder=recorder;
    const chunks=[];this.aborted=false;

    return new Promise((resolve,reject)=>{
      let raf,start;
      const cleanup=()=>{
        cancelAnimationFrame(raf);
        stream.getTracks().forEach(t=>t.stop());
        document.removeEventListener('visibilitychange',hide);
        this.recording=false;this.recorder=null;
        this.stage.update(0);
      };
      const hide=()=>{if(document.hidden)this.cancel();};
      document.addEventListener('visibilitychange',hide);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=e=>{cleanup();reject(e.error||Error('Recording failed'));};
      recorder.onstop=()=>{
        cleanup();
        if(this.aborted){reject(Error('Recording cancelled. Keep the tab visible.'));return;}
        this.blob30=new Blob(chunks,{type:mime});
        this.blob=this.blob30; // also set as latest blob for share()
        if(!this.blob30.size){reject(Error('Empty video.'));return;}
        if(this.url30)URL.revokeObjectURL(this.url30);
        this.url30=URL.createObjectURL(this.blob30);
        this.url=this.url30;
        onProgress(1);
        resolve({blob:this.blob30,url:this.url30,ext:mime.includes('mp4')?'mp4':'webm'});
      };
      recorder.start(250);
      start=performance.now();
      const tick=ms=>{
        if(!this.recording)return;
        const t=(ms-start)/1000;
        this.draw30(Math.min(DURATION,t));
        onProgress(Math.min(0.99,t/DURATION));
        if(t>=DURATION){if(recorder.state!=='inactive')recorder.stop();}
        else raf=requestAnimationFrame(tick);
      };
      raf=requestAnimationFrame(tick);
    });
  }

  // Schedule audio for the 30s video segments
  _scheduleAudio30(){
    const r=this.result;
    if(!r)return;
    const win=r.ending==='victory';
    const roast=this._bestRoast();

    // Segment 1 (0–6s): bg music already looping — nothing extra

    // Segment 2 (6–18s): play the roast reaction audio at t=6
    if(roast.q&&roast.option){
      const roastFile=`q${roast.q}-${roast.option.toLowerCase()}.mp3`;
      setTimeout(()=>{
        if(!this.recording)return;
        this.audio.play(roastFile);
      },6000);
    }

    // Segment 3 (18–30s): fate audio
    setTimeout(()=>{
      if(!this.recording)return;
      if(!win){
        // depression audio
        this.audio.playDepression(()=>{});
      } else {
        // victory sfx
        this.audio.sfx('victory');
      }
    },18000);
  }

  cancel(){
    if(this.recording&&this.recorder){
      this.aborted=true;
      if(this.recorder.state!=='inactive')this.recorder.stop();
    }
  }

  filename(ext){
    return 'beat-the-scroll-scorecard-'+(this.result?.name||'founder').replace(/[^a-z0-9_-]/gi,'-').slice(0,20)+'.'+ext;
  }

  download(blob,filename){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }

  // Build share caption
  caption(){
    const r=this.result;if(!r)return '';
    const win=r.ending==='victory';
    const roast=this._bestRoast();
    const short=roast.text.length>120?roast.text.slice(0,117)+'...':roast.text;
    return win
      ? `I just dethroned Sheru Bhai on THE SHERU SHOW with ${r.aura} AURA! 🏆\n\n"${short}"\n— Sheru Bhai, to me (before I won)\n\nWhitelist for Jammie 👉 jammie.ai\n#SheruShow #JammieAI #BeatTheScroll #StartupHumor`
      : `Sheru Bhai absolutely destroyed me on THE SHERU SHOW (${r.aura} AURA 💀)\n\n"${short}"\n— Sheru Bhai's final verdict on my startup\n\nWhitelist for Jammie 👉 jammie.ai\n#SheruShow #JammieAI #BeatTheScroll #Depression`;
  }

  async share(){
    const b=this.blob||await this.png();
    const ext=this.blob?(b.type.includes('mp4')?'mp4':'webm'):'png';
    const file=new File([b],this.filename(ext),{type:b.type});
    if(navigator.canShare?.({files:[file]})){
      await navigator.share({files:[file],title:'THE SHERU SHOW',text:this.caption()});
      return 'Shared';
    }
    this.download(b,this.filename(ext));
    return 'Saved your result. Upload it to your Story or Status.';
  }

  // Share to specific platform
  async shareTo(platform){
    const b=this.blob30||this.blob||await this.png();
    const ext=b.type.includes('mp4')?'mp4':(b.type.includes('webm')?'webm':'png');
    const filename=this.filename(ext);
    const file=new File([b],filename,{type:b.type});
    const cap=this.caption();

    // Mobile native share
    if(navigator.canShare?.({files:[file]})){
      await navigator.share({files:[file],title:'THE SHERU SHOW',text:cap});
      return 'Shared via native share sheet!';
    }

    // Desktop: download + copy caption + open platform
    this.download(b,filename);
    try{await navigator.clipboard.writeText(cap);}catch{}

    const urls={
      linkedin:'https://www.linkedin.com/feed/?shareActive=true',
      instagram:'https://www.instagram.com/'
    };
    window.open(urls[platform],'_blank','noopener');
    return `30s video downloaded & caption copied — paste and upload on ${platform==='linkedin'?'LinkedIn':'Instagram'}!`;
  }
}
