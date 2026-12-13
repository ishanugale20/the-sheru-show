import {CONFIG} from './config.js';
import {QUESTIONS} from '../data/questions.js';
export class Game {
 constructor(name='Founder'){this.name=String(name).trim().slice(0,24)||'Founder';this.aura=CONFIG.startAura;this.index=0;this.phase='intro';this.history=[];this.ending=null;}
 begin(){if(this.phase==='intro')this.phase='question';}
 answer(id){if(this.phase!=='question'||this.ending)return null;const q=QUESTIONS[this.index],o=q.options.find(o=>o.id===id);if(!o)return null;const delta=CONFIG.rewards[o.kind];this.aura=Math.max(0,this.aura+delta);const event={question:q.id,option:id,delta,aura:this.aura,...o};this.history.push(event);this.phase='reaction';if(this.aura>=CONFIG.winAura)this.finish('victory');else if(this.index===QUESTIONS.length-1)this.finish('defeat');return event;}
 next(){if(this.phase!=='reaction'||this.ending)return false;this.index++;this.phase='question';return true;}
 finish(result){if(this.ending)return;this.ending=result;this.phase='ending';}
 snapshot(){return {name:this.name,aura:this.aura,ending:this.ending,title:this.ending==='victory'?'Certified Ghop-Ghop Mogul':'LinkedIn Sympathy Poet',history:this.history.map(x=>({...x}))};}
}
export class Timeline {
 constructor(){this.time=0;this.queue=[];this.paused=false;}
 after(ms,fn){this.queue.push({at:this.time+ms,fn});this.queue.sort((a,b)=>a.at-b.at);}
 tick(ms){if(this.paused)return;this.time+=ms;let safety=0;while(this.queue[0]?.at<=this.time&&safety++<50)this.queue.shift().fn();}
 clear(){this.queue=[];this.time=0;this.paused=false;}
}
