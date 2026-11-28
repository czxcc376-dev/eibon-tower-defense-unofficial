/* Music King's nine-cell swap. The warning is fixed; the exchange is atomic. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,UNITS:U,ENEMIES:E,BOARD_ROWS:R,BOARD_COLS:C}=A;
 const RULES={windup:3,cooldown:38,firstDelay:18,sharedCooldown:24,shiftSeconds:.48,aftershockStun:.5};
 const alive=e=>e&&e.hp>0&&!e.dead&&!e.escaped;
 const inside=(u,a)=>u.lane>=a.laneMin&&u.lane<=a.laneMax&&u.col>=a.x1&&u.col<a.x2;
 const copy=a=>({...a});
 E.musicKing.skill='九格换位 · 错拍音波 · 后排余震';
 E.musicKing.advice='九格换位会随机锁定前、中、后场一片3×3区域，预警3秒后交换区域内角色位置；消音接线器或打断道具可在预警时取消。换位至少间隔38秒；后排音波命中附带0.5秒余震眩晕。';
 class Game extends Previous{
  constructor(options={}){super(options);this.musicRandom=A.makeRng(((options.seed??617)^0x718f1a2b)>>>0);this.musicShuffleGlobalReadyAt=0;}
  spawn(kind,lane,options={}){const e=super.spawn(kind,lane,options);if(e&&kind==='musicKing'){e.musicShuffleReadyAt=this.time+RULES.firstDelay;e.musicShuffle=null;e.musicShuffleHistory=[];}return e;}
  musicMovable(area){return this.units.filter(u=>u.hp>0&&u!==this.heldUnit&&!u.oneShot&&!U[u.kind].ground&&u.kind!=='mintCat'&&Number.isInteger(u.col)&&inside(u,area));}
  musicCellValid(u,cell){
   if(this.heldUnit&&this.heldUnit.lane===cell.lane&&this.heldUnit.col===cell.col)return false;
   return !this.isWater(cell.lane,cell.col)||u.kind==='haiyue'||!!this.platformAt(cell.lane,cell.col);
  }
  musicPermutation(area,random=true){
   const units=this.musicMovable(area).sort((a,b)=>a.id-b.id),n=units.length;if(n<2)return [];
   const cells=units.map(u=>({lane:u.lane,col:u.col}));
   const options=[];for(let offset=1;offset<n;offset++)if(units.every((u,i)=>this.musicCellValid(u,cells[(i+offset)%n])))options.push(offset);
   if(options.length){const offset=options[random?Math.floor(this.musicRandom()*options.length):0];return units.map((u,i)=>({u,from:cells[i],to:cells[(i+offset)%n]}));}
   const pairs=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(this.musicCellValid(units[i],cells[j])&&this.musicCellValid(units[j],cells[i]))pairs.push([i,j]);
   if(!pairs.length)return [];const [i,j]=pairs[random?Math.floor(this.musicRandom()*pairs.length):0];return [{u:units[i],from:cells[i],to:cells[j]},{u:units[j],from:cells[j],to:cells[i]}];
  }
  pickMusicShuffle(e){
   const regions=[];for(let lane=0;lane<=R-3;lane++)for(let col=0;col<=C-3;col++){
    const area={laneMin:lane,laneMax:lane+2,x1:col,x2:col+3,power:0};if(this.musicPermutation(area,false).length>=2)regions.push({...area,section:col<3?'rear':col>5?'front':'middle'});
   }
   if(!regions.length)return null;
   const other=regions.filter(a=>a.section!==e.musicShuffleHistory?.[0]?.section),pool=other.length?other:regions;
   const sections=[...new Set(pool.map(a=>a.section))],section=sections[Math.floor(this.musicRandom()*sections.length)],choices=pool.filter(a=>a.section===section);
   return choices[Math.floor(this.musicRandom()*choices.length)];
  }
  chargeMusicShuffle(e){
   if(!alive(e)||e.kind!=='musicKing'||!this.secondActSkillReady(e)||e.entryUntil>this.time||e.secondAct===1||e.windup>0||e.normalCast||e.recovery>0||e.motionUntil>this.time||e.stunUntil>this.time||this.isLaneFrozen(e.travelLane??e.lane)||this.time<e.musicShuffleReadyAt||this.time<this.musicShuffleGlobalReadyAt)return false;
   const area=this.pickMusicShuffle(e);if(!area){e.musicShuffleReadyAt=this.time+5;return false;}
   e.musicShuffle={area:copy(area),started:this.time,total:RULES.windup};e.musicShuffleHistory=[copy(area),...(e.musicShuffleHistory||[])].slice(0,4);e.secondActTargetLabel='';e.secondActTargetAnchor=null;e.secondActTargetId=null;
   e.telegraph=[copy(area)];e.skillName='九格换位';e.skillFamily='major';e.comboStep={tier:'major',last:true,windup:RULES.windup,recovery:1.5,gap:5};e.windup=e.windupTotal=RULES.windup;e.normalCast=null;e.motionUntil=0;e.commandAt=0;e.moving=false;e.skillIndex++;
   e.musicShuffleReadyAt=this.time+RULES.cooldown;this.musicShuffleGlobalReadyAt=this.time+RULES.sharedCooldown;this.emit('musicShuffleWarning',{enemyId:e.id,area:copy(area),seconds:RULES.windup});this.emit('warning');return true;
  }
  chargeBoss(e){if(e.kind==='musicKing'&&this.chargeMusicShuffle(e))return;return super.chargeBoss(e);}
  bossAreas(e){return e.musicShuffle?[copy(e.musicShuffle.area)]:super.bossAreas(e);}
  bossSkillDamage(e,area){return e.musicShuffle?0:super.bossSkillDamage(e,area);}
  canCancelMusicShuffle(){return ['running','preparing'].includes(this.phase)&&this.enemies.some(e=>alive(e)&&e.musicShuffle&&e.windup>0);}
  cancelMusicShuffle(){
   if(!['running','preparing'].includes(this.phase))return {ok:false,error:'请先继续战斗'};
   const e=this.enemies.filter(e=>alive(e)&&e.musicShuffle&&e.windup>0).sort((a,b)=>a.windup-b.windup||a.id-b.id)[0];if(!e)return {ok:false,error:'九格换位预警时才能使用'};
   const area=copy(e.musicShuffle.area);e.musicShuffle=null;e.windup=0;e.telegraph=null;e.recovery=Math.max(e.recovery,1.5);e.shot=Math.max(e.shot,5);e.musicShuffleReadyAt=this.time+RULES.cooldown;e.motionUntil=0;e.normalCast=null;e.skillName='';
   this.effects.push({kind:'musicSwap',stage:'cancel',area,lane:area.laneMin,x:(area.x1+area.x2)/2,ttl:.65,total:.65});this.emit('musicShuffleCancelled',{enemyId:e.id});return {ok:true,enemyId:e.id};
  }
  releaseMusicShuffle(e){
   const area=copy(e.musicShuffle.area),moves=this.musicPermutation(area);
   for(const {u,from,to}of moves){u.lane=to.lane;u.col=to.col;u.x=to.col+.5;u.musicShift={from,to,started:this.time,until:this.time+RULES.shiftSeconds};}
   if(moves.length)this.refreshCombos();
   e.musicShuffle=null;e.windup=0;e.telegraph=null;e.recovery=1.5;e.shot=5;e.anim=.6;e.motion='skill';e.motionUntil=this.time+.6;e.normalCast=null;e.commandAt=0;e.musicShuffleReadyAt=this.time+RULES.cooldown;this.bossSkillReadyAt=this.time+2.2;
   this.effects.push({kind:'musicSwap',stage:'release',area,moves:moves.map(({u,from,to})=>({id:u.id,from,to})),lane:area.laneMin,x:(area.x1+area.x2)/2,ttl:RULES.shiftSeconds,total:RULES.shiftSeconds});this.emit('bossSkill',{kind:e.kind,tier:'major',skill:'musicShuffle',moved:moves.length});
  }
  withMusicDamage(e,fn){const prior=this.musicDamageSource;this.musicDamageSource=e?.kind==='musicKing'?e:null;try{return fn();}finally{this.musicDamageSource=prior;}}
  releaseBoss(e){if(e.musicShuffle){this.releaseMusicShuffle(e);return;}return this.withMusicDamage(e,()=>super.releaseBoss(e));}
  updateBossNormal(e,dt){return this.withMusicDamage(e,()=>super.updateBossNormal(e,dt));}
  pressurePulse(zone,e){return this.withMusicDamage(e,()=>super.pressurePulse(zone,e));}
  damageUnit(u,amount,options={}){
   const before=u?.hp+(u?.shield||0),source=this.musicDamageSource,result=super.damageUnit(u,amount,options);
   if(source&&u?.hp>0&&u.hp+(u.shield||0)<before&&!(u.resistUntil>this.time)&&(u.col<=5||this.units.some(v=>v!==u&&v.hp>0&&v.lane===u.lane&&v.col>u.col))){
    u.musicStunUntil=this.time+RULES.aftershockStun;u.sleepUntil=Math.max(u.sleepUntil||0,u.musicStunUntil);u.anim=0;
    this.effects.push({kind:'musicAftershock',lane:u.lane,x:u.x,ttl:.5,total:.5});
   }return result;
  }
  cleanseUnit(u,...args){const r=super.cleanseUnit(u,...args);u.musicStunUntil=0;return r;}
  breakBoss(e){super.breakBoss(e);if(e.musicShuffle&&!e.windup){e.musicShuffle=null;e.musicShuffleReadyAt=this.time+RULES.cooldown;}}
  kill(e,...args){super.kill(e,...args);if(!alive(e))e.musicShuffle=null;}
  tick(dt){super.tick(dt);for(const e of this.enemies)if(e.musicShuffle&&(!alive(e)||!e.windup))e.musicShuffle=null;for(const u of this.units)if(u.musicShift?.until<=this.time)delete u.musicShift;}
 }
 function drawGround(c,g,p,{CW,CH}){
  c.save();
  for(const e of g.enemies.filter(e=>alive(e)&&e.musicShuffle&&e.windup>0)){
   const a=e.musicShuffle.area,progress=1-e.windup/e.windupTotal;c.strokeStyle='#68d4d1';c.lineWidth=2;c.globalAlpha=.6+progress*.3;
   for(let lane=a.laneMin;lane<=a.laneMax;lane++)for(let col=a.x1;col<a.x2;col++){const q=p.point(col+.5,lane+.78);c.beginPath();c.arc(q.x,q.y,CW*.12,Math.PI*.12,Math.PI*1.65);c.stroke();c.beginPath();c.moveTo(q.x+CW*.05,q.y-CH*.11);c.lineTo(q.x+CW*.12,q.y-CH*.045);c.lineTo(q.x+CW*.035,q.y-CH*.025);c.stroke();}
  }
  for(const f of g.effects.filter(f=>['musicSwap','musicAftershock'].includes(f.kind))){
   const t=1-f.ttl/f.total;c.globalAlpha=Math.min(1,(1-t)*2);c.strokeStyle=f.stage==='cancel'?'#88d7a8':'#68d4d1';c.lineWidth=2;
   if(f.kind==='musicAftershock'){const q=p.point(f.x,f.lane+.78);c.beginPath();c.ellipse(q.x,q.y,CW*(.1+t*.28),CH*(.035+t*.08),0,0,Math.PI*2);c.stroke();}
   else for(const m of f.moves||[]){const from=p.point(m.from.col+.5,m.from.lane+.78),to=p.point(m.to.col+.5,m.to.lane+.78);c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();}
  }
  c.restore();
 }
 A.Game=Game;A.MUSIC_DISPLACEMENT=RULES;root.EibonMusicFX={drawGround};
})(typeof window!=='undefined'?window:globalThis);
