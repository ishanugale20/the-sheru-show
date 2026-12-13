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
  // Segment 1 (0–6s):   Neon aura reveal + branding + Sheru intro
  // Segment 2 (6–18s):  Sheru talking roast — animated character + kinetic subtitles
  // Segment 3 (18–30s): Fate — depression meme OR pair pad gaye
  draw30(t) {
    const c=this.ctx,W=1080,H=1920,r=this.result;
    if(!r)return;
    const win=r.ending==='victory';
    const roast=this._bestRoast();

    // ── helpers ─────────────────────────────────────────────────
    const ease=x=>x<0.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const lerp=(a,b,t)=>a+(b-a)*t;

    // ── neon glow text helper ────────────────────────────────────
    const glowText=(text,fx,fy,size,col,glowCol,maxW)=>{
      c.save();
      c.shadowColor=glowCol||col;c.shadowBlur=40;
      c.fillStyle=col;c.font=`900 ${size}px Impact,Arial`;
      c.textAlign='center';c.fillText(text,fx,fy,maxW||W-80);
      c.shadowBlur=0;c.restore();
    };

    // ── draw Sheru Bhai character (pure canvas) ──────────────────
    // cx,cy = chest centre, scale, mood: 'idle'|'talk'|'bow'|'despair'
    const drawSheru=(cx,cy,sc,mood,animT)=>{
      c.save();c.translate(cx,cy);c.scale(sc,sc);

      // ── body ────────────────────────────────────────────────
      const bodyBob=mood==='talk'?Math.sin(animT*8)*4:mood==='idle'?Math.sin(animT*2)*2:0;

      // suit jacket — dark blue/charcoal
      c.fillStyle='#1a1a2e';
      c.beginPath();
      c.moveTo(-110,bodyBob);c.lineTo(-130,320+bodyBob);c.lineTo(130,320+bodyBob);c.lineTo(110,bodyBob);
      c.closePath();c.fill();

      // white shirt/collar
      c.fillStyle='#f0e6d3';
      c.beginPath();
      c.moveTo(-30,bodyBob+10);c.lineTo(0,bodyBob+60);c.lineTo(30,bodyBob+10);
      c.closePath();c.fill();

      // denim jacket lapels (signature look)
      c.fillStyle='#2255aa';
      c.beginPath();
      c.moveTo(-110,bodyBob);c.lineTo(-60,bodyBob+120);c.lineTo(-30,bodyBob+10);
      c.closePath();c.fill();
      c.beginPath();
      c.moveTo(110,bodyBob);c.lineTo(60,bodyBob+120);c.lineTo(30,bodyBob+10);
      c.closePath();c.fill();

      // tie
      c.fillStyle='#e52e49';
      c.beginPath();
      c.moveTo(-12,bodyBob+60);c.lineTo(12,bodyBob+60);c.lineTo(8,bodyBob+200);c.lineTo(0,bodyBob+220);c.lineTo(-8,bodyBob+200);
      c.closePath();c.fill();

      // arms
      if(mood==='bow'){
        // bow — arms forward folded (namaste)
        const bowAngle=Math.min(1,animT*2);
        c.fillStyle='#1a1a2e';
        // left arm forward
        c.save();c.translate(-80,bodyBob+80);c.rotate(lerp(0.3,1.2,bowAngle));
        c.fillRect(-20,-15,120,38);c.restore();
        // right arm forward
        c.save();c.translate(80,bodyBob+80);c.rotate(lerp(-0.3,-1.2,bowAngle));
        c.fillRect(-100,-15,120,38);c.restore();
        // hands in namaste
        c.fillStyle='#c8956b';
        c.beginPath();c.arc(lerp(-80,0,bowAngle*0.8),bodyBob+lerp(140,200,bowAngle),28,0,Math.PI*2);c.fill();
        c.beginPath();c.arc(lerp(80,0,bowAngle*0.8),bodyBob+lerp(140,200,bowAngle),28,0,Math.PI*2);c.fill();
      } else if(mood==='despair'){
        // despair — right hand near temple (Indian meme gesture)
        const shake=Math.sin(animT*12)*8;
        c.fillStyle='#1a1a2e';
        c.save();c.translate(80,bodyBob+40);c.rotate(-0.9+Math.sin(animT*8)*0.1);
        c.fillRect(-20,-15,100,35);c.restore();
        // hand near temple
        c.fillStyle='#c8956b';
        c.beginPath();c.arc(140+shake,bodyBob-80+Math.sin(animT*12)*5,30,0,Math.PI*2);c.fill();
        // left arm down
        c.fillStyle='#1a1a2e';
        c.save();c.translate(-80,bodyBob+40);c.rotate(0.4);
        c.fillRect(-20,-15,110,35);c.restore();
      } else {
        // idle/talk — arms at sides with talk gesture
        const talkSwing=mood==='talk'?Math.sin(animT*6)*0.15:0;
        c.fillStyle='#1a1a2e';
        c.save();c.translate(-95,bodyBob+60);c.rotate(0.2+talkSwing);
        c.fillRect(-18,-15,110,36);c.restore();
        c.save();c.translate(95,bodyBob+60);c.rotate(-0.2-talkSwing);
        c.fillRect(-92,-15,110,36);c.restore();
        // hands
        c.fillStyle='#c8956b';
        c.beginPath();c.arc(-95+Math.cos(0.2+talkSwing)*100,bodyBob+60+Math.sin(0.2+talkSwing)*100+20,25,0,Math.PI*2);c.fill();
        c.beginPath();c.arc(95+Math.cos(-0.2-talkSwing)*(-100),bodyBob+60+Math.sin(-0.2-talkSwing)*100+20,25,0,Math.PI*2);c.fill();
      }

      // neck
      c.fillStyle='#c8956b';
      c.fillRect(-28,bodyBob-32,56,45);

      // ── HEAD ────────────────────────────────────────────────
      let headX=0,headY=bodyBob-120;
      if(mood==='bow'){
        const bowP=Math.min(1,animT*2);
        headX=lerp(0,-20,bowP);headY=lerp(bodyBob-120,bodyBob+60,bowP);
      } else if(mood==='despair'){
        headX=Math.sin(animT*5)*6;headY=bodyBob-110;
      } else if(mood==='talk'){
        headX=Math.sin(animT*3)*10;headY=bodyBob-120+Math.sin(animT*4)*5;
      }

      // head shadow
      c.fillStyle='rgba(0,0,0,0.3)';
      c.beginPath();c.ellipse(headX+6,headY+106,96,112,0,0,Math.PI*2);c.fill();

      // face
      c.fillStyle='#c8956b';
      c.beginPath();c.ellipse(headX,headY,90,108,0,0,Math.PI*2);c.fill();

      // hair — slicked back (signature)
      c.fillStyle='#1a1008';
      c.beginPath();
      c.ellipse(headX,headY-60,88,55,0,Math.PI,Math.PI*2);c.fill();
      // hair shine
      c.fillStyle='rgba(255,255,255,0.12)';
      c.beginPath();c.ellipse(headX-20,headY-75,30,15,-0.3,0,Math.PI*2);c.fill();

      // eyebrows — expressive
      const browRaise=mood==='talk'?Math.sin(animT*8)*8:mood==='despair'?10:0;
      c.fillStyle='#1a1008';c.lineWidth=8;c.lineCap='round';c.strokeStyle='#1a1008';
      c.beginPath();c.moveTo(headX-55,headY-30-browRaise);c.quadraticCurveTo(headX-30,headY-42-browRaise,headX-10,headY-30-browRaise);c.stroke();
      c.beginPath();c.moveTo(headX+55,headY-30-browRaise);c.quadraticCurveTo(headX+30,headY-42-browRaise,headX+10,headY-30-browRaise);c.stroke();

      // eyes
      c.fillStyle='#1a0a05';
      c.beginPath();c.ellipse(headX-33,headY-14,16,mood==='despair'?10:14,0,0,Math.PI*2);c.fill();
      c.beginPath();c.ellipse(headX+33,headY-14,16,mood==='despair'?10:14,0,0,Math.PI*2);c.fill();
      // eye whites
      c.fillStyle='#fff';
      c.beginPath();c.ellipse(headX-37,headY-18,7,6,0,0,Math.PI*2);c.fill();
      c.beginPath();c.ellipse(headX+37,headY-18,7,6,0,0,Math.PI*2);c.fill();

      // nose
      c.strokeStyle='#a06840';c.lineWidth=4;c.lineCap='round';
      c.beginPath();c.moveTo(headX,headY-5);c.lineTo(headX-14,headY+18);c.lineTo(headX+14,headY+18);c.stroke();

      // mouth — animated
      c.strokeStyle='#7a3f20';c.lineWidth=5;c.lineCap='round';
      if(mood==='talk'){
        const mouthOpen=Math.abs(Math.sin(animT*9))*20;
        // talking mouth open/close
        c.beginPath();c.moveTo(headX-30,headY+42);c.quadraticCurveTo(headX,headY+50+mouthOpen,headX+30,headY+42);c.stroke();
        if(mouthOpen>8){
          c.fillStyle='#5a1f10';
          c.beginPath();c.ellipse(headX,headY+50,25,mouthOpen/2,0,0,Math.PI*2);c.fill();
        }
      } else if(mood==='despair'){
        // sad drooping mouth
        c.beginPath();c.moveTo(headX-30,headY+50);c.quadraticCurveTo(headX,headY+38,headX+30,headY+50);c.stroke();
      } else if(mood==='bow'){
        // neutral smile
        c.beginPath();c.moveTo(headX-25,headY+44);c.quadraticCurveTo(headX,headY+56,headX+25,headY+44);c.stroke();
      } else {
        // smug smirk
        c.beginPath();c.moveTo(headX-30,headY+44);c.quadraticCurveTo(headX+5,headY+58,headX+32,headY+46);c.stroke();
      }

      // signature beard stubble
      c.fillStyle='rgba(50,25,10,0.35)';
      c.beginPath();c.ellipse(headX,headY+50,45,28,0,0,Math.PI);c.fill();

      // glasses (iconic)
      c.strokeStyle='#2a1a08';c.lineWidth=5;c.fillStyle='rgba(100,160,255,0.12)';
      c.beginPath();c.rect(headX-62,headY-32,46,30);c.fill();c.stroke();
      c.beginPath();c.rect(headX+16,headY-32,46,30);c.fill();c.stroke();
      // bridge
      c.beginPath();c.moveTo(headX-16,headY-16);c.lineTo(headX+16,headY-16);c.stroke();
      // temples
      c.beginPath();c.moveTo(headX-62,headY-16);c.lineTo(headX-90,headY-10);c.stroke();
      c.beginPath();c.moveTo(headX+62,headY-16);c.lineTo(headX+90,headY-10);c.stroke();

      c.restore();
    };

    // ── draw golden aura rays ────────────────────────────────────
    const drawAuraRays=(cx,cy,radius,alpha,t2)=>{
      c.save();c.globalAlpha=alpha;
      for(let i=0;i<16;i++){
        const angle=(i/16)*Math.PI*2+t2*0.5;
        const len=radius*(0.7+0.3*Math.sin(t2*3+i));
        const grd=c.createLinearGradient(cx,cy,cx+Math.cos(angle)*len,cy+Math.sin(angle)*len);
        grd.addColorStop(0,'#f4ca70');grd.addColorStop(1,'rgba(244,202,112,0)');
        c.strokeStyle=grd;c.lineWidth=3+Math.sin(t2*4+i)*2;
        c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(angle)*len,cy+Math.sin(angle)*len);c.stroke();
      }
      c.restore();
    };

    // ── draw confetti particles ──────────────────────────────────
    const drawConfetti=(t2,intensity)=>{
      const cols=['#f4ca70','#e52e49','#fff4e2','#da6bf5','#78bd9c','#4fc3f7','#ff7043'];
      for(let i=0;i<80*intensity;i++){
        const px=((i*173+t2*120)%W);
        const py=((i*97+t2*200+i*30)%H);
        const size=4+Math.sin(i*0.7)*3;
        c.fillStyle=cols[i%cols.length];
        c.globalAlpha=0.6+0.4*Math.sin(i+t2*2);
        c.save();c.translate(px,py);c.rotate(t2*2+i);
        c.fillRect(-size/2,-size/4,size,size/2);
        c.restore();
      }
      c.globalAlpha=1;
    };

    // ─────────────────────────────────────────────────────────────
    // SEGMENT 1 (0–6s): Neon Aura Reveal
    // ─────────────────────────────────────────────────────────────
    if(t<6){
      const prog=clamp(t/5,0,1);

      // animated neon gradient bg
      const bg=c.createLinearGradient(0,0,W,H);
      bg.addColorStop(0,win?'#3d0f2e':'#1a0d2e');
      bg.addColorStop(0.5,win?'#1a0a2a':'#0a0518');
      bg.addColorStop(1,'#070310');
      c.fillStyle=bg;c.fillRect(0,0,W,H);

      // animated neon grid lines
      c.save();c.globalAlpha=0.07;c.strokeStyle='#da6bf5';c.lineWidth=1;
      for(let i=0;i<W;i+=80){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke();}
      for(let j=0;j<H;j+=80){c.beginPath();c.moveTo(0,j);c.lineTo(W,j);c.stroke();}
      c.restore();

      // pulsing neon border
      const bPulse=0.4+0.4*Math.sin(t*5);
      c.strokeStyle=`rgba(218,107,245,${bPulse})`;c.lineWidth=6;c.strokeRect(30,30,W-60,H-60);
      c.strokeStyle=`rgba(244,202,112,${bPulse*0.5})`;c.lineWidth=2;c.strokeRect(44,44,W-88,H-88);

      // branding header
      c.textAlign='center';
      c.shadowColor='#da6bf5';c.shadowBlur=30;
      c.fillStyle='#f4ca70';c.font='900 52px Impact,Arial';c.fillText('THE SHERU SHOW',W/2,140);
      c.shadowBlur=0;
      c.fillStyle='#c6b1c6';c.font='bold 24px Arial';c.fillText('JAMMIE PRESENTS  ·  BEAT THE SCROLL',W/2,195);

      // Sheru Bhai — idle, entering from right
      const sheruX=lerp(W+200,W/2+80,ease(clamp(t/2,0,1)));
      drawSheru(sheruX,980,1.4,'idle',t);

      // aura count-up — big neon number
      const displayAura=Math.round(r.aura*ease(prog));
      c.shadowColor=win?'#f4ca70':'#ff859b';c.shadowBlur=60;
      c.fillStyle=win?'#f4ca70':'#ff859b';
      c.font='900 300px Impact,Arial';c.textAlign='center';
      c.fillText(auraLabel(displayAura),W/2,680);
      c.shadowBlur=0;
      c.fillStyle='#fff4e2';c.font='900 48px Impact,Arial';c.fillText('AURA',W/2,740);

      // founder name fade in
      const nA=clamp((t-1.5)*1.5,0,1);
      if(nA>0){
        c.globalAlpha=nA;
        c.fillStyle='#fff4e2';c.font='900 72px Impact,Arial';c.fillText(r.name.toUpperCase(),W/2,840,900);
        c.fillStyle='#c6b1c6';c.font='28px Arial';c.fillText(r.title,W/2,895,880);
        c.globalAlpha=1;
      }

      // Jammie CTA badge
      const jA=clamp((t-3.5)*2,0,1);
      if(jA>0){
        c.globalAlpha=jA;
        // green pill
        c.fillStyle='#1a6b3c';
        c.beginPath();c.roundRect(255,1130,570,80,40);c.fill();
        c.fillStyle='#fff';c.font='bold 30px Arial';
        c.fillText('🚀 Whitelist at jammie.ai',W/2,1180);
        c.globalAlpha=1;
      }

    // ─────────────────────────────────────────────────────────────
    // SEGMENT 2 (6–18s): Sheru Talking Roast
    // ─────────────────────────────────────────────────────────────
    } else if(t<18){
      const seg=clamp((t-6)/12,0,1);
      const lt=t-6; // local time 0–12

      // moody dramatic bg — dark purple/red
      const bg=c.createLinearGradient(0,0,0,H);
      bg.addColorStop(0,'#1a0510');bg.addColorStop(0.4,'#0d0318');bg.addColorStop(1,'#060110');
      c.fillStyle=bg;c.fillRect(0,0,W,H);

      // animated red spotlight from top
      const spotGrd=c.createRadialGradient(W/2,-50,80,W/2,-50,900);
      spotGrd.addColorStop(0,'rgba(229,46,73,0.18)');
      spotGrd.addColorStop(0.6,'rgba(229,46,73,0.04)');
      spotGrd.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=spotGrd;c.fillRect(0,0,W,H);

      // scanline texture
      c.save();c.globalAlpha=0.06;c.fillStyle='#000';
      for(let y=0;y<H;y+=3){c.fillRect(0,y,W,1);}
      c.restore();

      // ── SHERU front and centre, talking ──
      // slight zoom-in over the segment
      const zoom=1.4+seg*0.25;
      const shakeX=lt>8?Math.sin(lt*15)*6:0; // dramatic shake at end
      drawSheru(W/2+shakeX,1150,zoom,'talk',lt);

      // neon "ROAST" label
      c.textAlign='center';
      c.shadowColor='#e52e49';c.shadowBlur=25;
      c.fillStyle='#e52e49';c.font='900 44px Impact,Arial';
      c.fillText('💬 SHERU BHAI KA ROAST',W/2,120);
      c.shadowBlur=0;

      // giant quote mark bg
      c.globalAlpha=0.07;
      c.fillStyle='#f4ca70';c.font='900 500px Georgia';
      c.fillText('"',120,750);
      c.globalAlpha=1;

      // roast subtitle — kinetic word-by-word reveal
      const words=roast.text.split(' ');
      const revealCount=Math.max(1,Math.round(words.length*clamp(seg*2.2,0,1)));
      const partial=words.slice(0,revealCount).join(' ');

      // subtitle box bg
      c.fillStyle='rgba(0,0,0,0.65)';
      c.beginPath();c.roundRect(50,220,980,480,16);c.fill();

      // kinetic text with colour-popping last word
      c.fillStyle='#fff4e2';c.font='bold 54px Arial';
      const lines=this._splitLines(c,partial,920,54);
      const startY=220+240-((lines.length-1)*72)/2;
      lines.forEach((line,i)=>{
        // last word in gold
        if(i===lines.length-1&&revealCount<words.length){
          c.fillStyle='#fff4e2';
        } else if(i===lines.length-1){
          c.fillStyle='#f4ca70';
          c.shadowColor='#f4ca70';c.shadowBlur=15;
        } else {
          c.fillStyle='#fff4e2';c.shadowBlur=0;
        }
        c.fillText(line,W/2,startY+i*72,960);
        c.shadowBlur=0;
      });

      // source tag
      if(seg>0.5){
        const sA=clamp((seg-0.5)*4,0,1);
        c.globalAlpha=sA;
        c.fillStyle='#f4ca70';c.font='bold 30px Arial';
        c.fillText('— Sheru Bhai, to '+r.name,W/2,730,900);
        c.globalAlpha=1;
      }

      // aura badge — slides up from bottom
      if(seg>0.65){
        const bA=clamp((seg-0.65)*5,0,1);
        const bY=lerp(H+100,1420,ease(bA));
        c.save();c.globalAlpha=bA;
        // badge bg
        const bdgGrd=c.createLinearGradient(200,bY-80,880,bY+40);
        bdgGrd.addColorStop(0,'#2d1b38');bdgGrd.addColorStop(1,'#1a1030');
        c.fillStyle=bdgGrd;
        c.beginPath();c.roundRect(200,bY-80,680,130,12);c.fill();
        c.strokeStyle='#f4ca7066';c.lineWidth=2;
        c.beginPath();c.roundRect(200,bY-80,680,130,12);c.stroke();
        c.fillStyle='#f4ca70';c.font='900 80px Impact,Arial';c.textAlign='center';
        c.fillText(auraLabel(r.aura)+' AURA',W/2,bY);
        c.restore();
      }

    // ─────────────────────────────────────────────────────────────
    // SEGMENT 3 (18–30s): Fate
    // ─────────────────────────────────────────────────────────────
    } else {
      const seg=clamp((t-18)/12,0,1);
      const lt=t-18;

      if(!win){
        // ── DEPRESSION FATE ─────────────────────────────────
        // desaturated, dark, moody
        const flicker=Math.sin(t*23)*0.025;
        c.fillStyle=`rgb(${Math.round(flicker*15)},0,${Math.round(flicker*8)})`;
        c.fillRect(0,0,W,H);

        // heavy scanlines
        c.save();c.globalAlpha=0.35;c.fillStyle='#000';
        for(let y=0;y<H;y+=4){c.fillRect(0,y,W,2);}
        c.restore();

        // vignette
        const vig=c.createRadialGradient(W/2,H/2,300,W/2,H/2,900);
        vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,0.85)');
        c.fillStyle=vig;c.fillRect(0,0,W,H);

        // Sheru despair — front centre, hand near temple
        const sheruAlpha=clamp(lt*1.5,0,1);
        c.globalAlpha=sheruAlpha;
        drawSheru(W/2,1050,1.55,'despair',lt);
        c.globalAlpha=1;

        // "DEPRESSION" title — dramatic slow zoom
        const dZoom=1+seg*0.15;
        c.save();c.translate(W/2,H/2);c.scale(dZoom,dZoom);
        c.textAlign='center';
        c.shadowColor='rgba(229,46,73,0.9)';c.shadowBlur=50;
        c.fillStyle='#ffffff';
        c.font='900 148px Georgia';
        c.fillText('DEPRESSION',0,0);
        c.shadowBlur=0;
        c.restore();

        const tA=clamp((seg-0.15)*3,0,1);
        if(tA>0){
          c.globalAlpha=tA;
          c.textAlign='center';
          c.fillStyle='#aaaaaa';c.font='bold 38px Arial';
          c.fillText('Funding gone. Dreams pending.',W/2,980,900);
          c.fillStyle='#555';c.font='bold 30px Arial';
          c.fillText('Aura: '+r.aura+' points',W/2,1040);
          c.globalAlpha=1;
        }

        // glitch bars
        if(Math.random()<0.12){
          c.save();c.globalAlpha=Math.random()*0.5;
          c.fillStyle=`rgba(229,46,73,1)`;
          c.fillRect(0,Math.random()*H,W,Math.random()*10+2);
          c.restore();
        }

        if(seg>0.6){
          const gA=clamp((seg-0.6)*4,0,1);
          c.globalAlpha=gA;
          c.fillStyle='#1a6b3c';
          c.beginPath();c.roundRect(255,1200,570,80,40);c.fill();
          c.fillStyle='#fff';c.font='bold 28px Arial';
          c.textAlign='center';c.fillText('Try again at jammie.ai',W/2,1250);
          c.globalAlpha=1;
        }

      } else {
        // ── PAIR PAD GAYE FATE ───────────────────────────────
        // golden, glorious, celebratory
        const bg=c.createLinearGradient(0,0,W,H);
        bg.addColorStop(0,'#2a1505');bg.addColorStop(0.4,'#1a1008');bg.addColorStop(1,'#0d0a04');
        c.fillStyle=bg;c.fillRect(0,0,W,H);

        // aura rays behind Sheru
        const rayAlpha=clamp(seg*3,0,0.6);
        drawAuraRays(W/2,900,600,rayAlpha,t);

        // confetti
        if(seg>0.3)drawConfetti(t,clamp((seg-0.3)*2,0,1));

        // Sheru bowing — bow animation
        const bowProgress=clamp((lt-1)/4,0,1);
        c.globalAlpha=clamp(lt*2,0,1);
        drawSheru(W/2,1050,1.55,'bow',bowProgress);
        c.globalAlpha=1;

        // "PAIR PAD GAYE" title
        const titA=clamp(seg*4,0,1);
        c.globalAlpha=titA;
        c.textAlign='center';
        c.shadowColor='#f4ca70';c.shadowBlur=50;
        c.fillStyle='#f4ca70';c.font='900 108px Impact,Arial';
        c.fillText('SHERU BHAI',W/2,220);
        c.shadowBlur=20;
        c.fillStyle='#fff4e2';c.font='900 88px Impact,Arial';
        c.fillText('PAIR PAD GAYE 🙇',W/2,330);
        c.shadowBlur=0;
        c.fillStyle='#c6b1c6';c.font='30px Arial';
        c.fillText(r.name+' ne Sheru ko jeet liya.',W/2,400,900);
        c.globalAlpha=1;

        // giant aura
        if(seg>0.25){
          const aA=clamp((seg-0.25)*4,0,1);
          c.globalAlpha=aA;
          c.shadowColor='#f4ca70';c.shadowBlur=70;
          c.fillStyle='#f4ca70';c.font='900 240px Impact,Arial';
          c.fillText(auraLabel(r.aura),W/2,730);
          c.shadowBlur=0;
          c.fillStyle='#fff4e2';c.font='900 48px Impact,Arial';
          c.fillText('FINAL AURA',W/2,790);
          c.globalAlpha=1;
        }

        if(seg>0.5){
          const qA=clamp((seg-0.5)*4,0,1);
          c.globalAlpha=qA;
          c.fillStyle='#f4ca70';c.font='bold 40px Arial';
          c.textAlign='center';
          c.fillText('Aap wahan nahi, yahan aaiye.',W/2,860,900);
          c.globalAlpha=1;
        }

        if(seg>0.7){
          const jA=clamp((seg-0.7)*5,0,1);
          c.globalAlpha=jA;
          c.fillStyle='#1a6b3c';
          c.beginPath();c.roundRect(230,1200,620,80,40);c.fill();
          c.fillStyle='#fff';c.font='bold 30px Arial';
          c.textAlign='center';c.fillText('🚀 Whitelist at jammie.ai',W/2,1250);
          c.globalAlpha=1;
        }
      }
    }

    // ── watermark always visible ─────────────────────────────────
    c.textAlign='center';c.fillStyle='rgba(198,177,198,0.45)';c.font='bold 22px Arial';
    c.fillText('THE SHERU SHOW  ·  jammie.ai',W/2,H-28);
  }

  // split text into lines fitting maxW at given fontSize
  _splitLines(ctx,text,maxW,fontSize){
    ctx.font=`bold ${fontSize}px Arial`;
    const words=text.split(' ');let line='',lines=[];
    for(const w of words){
      const n=line?line+' '+w:w;
      if(ctx.measureText(n).width>maxW&&line){lines.push(line);line=w;}
      else line=n;
    }
    if(line)lines.push(line);
    return lines;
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
