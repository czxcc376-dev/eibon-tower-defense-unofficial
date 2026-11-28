/* A short approach to a selected sandbox boss, using the authored lesson queues. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E}=A;
 if(A.BOSS_LAB_APPROACH_VERSION)return;
 const RULES={waves:6,counts:[6,9,12,14,16,8],heavyBudget:[1,2,2,2,3,2]};
 const ordinary=kind=>E[kind]&&!E[kind].boss&&!E[kind].fieldItem&&!E[kind].loot;
 const copy=value=>JSON.parse(JSON.stringify(value));
 function bossLabApproachFor(kind){
  if(!E[kind]?.boss)return null;
  const source=A.CAMPAIGN.find(s=>s.boss===kind&&s.curriculum?.type==='boss');
  if(!source)return null;
  const indexes=[0,1,2,3,4,source.waves-1],waveEnemies=indexes.map(index=>[...new Set((source.waveEnemies?.[index]||E[kind].troops||[]).filter(ordinary))]);
  const tips=['先建立阵线，观察第一种机制。','补齐防线，练习对应的克制方式。','组合运用技能，处理不同来路的敌人。','练习更密集的敌潮，保住关键辅助。','留出撤回与补位的空间，准备首领入场。',E[kind].advice];
  return {...copy(source),id:'lab-'+kind,name:E[kind].name+' · 自由试验',waves:RULES.waves,count:RULES.counts[0],
   counts:RULES.counts.slice(),gaps:[4,3.5,3.1,2.9,2.7,3.1],waveEnemies,
   waveLanes:indexes.map(index=>(source.waveLanes?.[index]||source.lanes||[0,1,2,3,4]).slice()),
   waveHeavyBudget:RULES.heavyBudget.slice(),waveCaps:indexes.map(index=>({...source.waveCaps?.[index]})),
   pool:[...new Set(['box','bill',...waveEnemies.flat()])],encounters:[...new Set(waveEnemies.flat())],
   intro:'前五波练习相关机制，第6波'+E[kind].name+'入场。',
   curriculum:{type:'boss',objective:'自由试验 · 首领前哨',steps:tips.map((tip,i)=>({wave:i+1,title:i===5?'首领实战':'准备波 '+(i+1)+' / 5',tip})),counters:copy(source.curriculum.counters||[])}};
 }
 class Game extends Previous{
  constructor(options={}){
   super(options);
   this.bossLabApproach=this.sandbox?bossLabApproachFor(this.labBoss):null;
   if(!this.bossLabApproach)return;
   this.maxWaves=RULES.waves;
   this.spaceRule=this.bossLabApproach.space||null;
   this.syncFieldSpace();
   this.waveHint=this.bossLabApproach.intro;
  }
  stageBosses(){return this.bossLabApproach?[this.bossLabApproach.boss]:super.stageBosses();}
  bossLabWavePlan(wave=this.wave||1){
   if(!this.bossLabApproach||!Number.isInteger(wave)||wave<1||wave>RULES.waves)return null;
   const chapter=this.chapter;
   this.chapter=this.bossLabApproach;
   try{return super.campaignWavePlan(wave);}finally{this.chapter=chapter;}
  }
  beginWave(){
   if(!this.bossLabApproach)return super.beginWave();
   if(this.wave>=RULES.waves)return;
   // Borrow only the authored queue. The sandbox keeps its own roster,
   // resource rules, combat values and settlement identity between calls.
   const chapter=this.chapter,labBoss=this.labBoss;
   this.chapter=this.bossLabApproach;this.labBoss=null;
   try{return super.beginWave();}finally{this.chapter=chapter;this.labBoss=labBoss;}
  }
  tick(dt){
   if(!this.bossLabApproach)return super.tick(dt);
   // Legacy labBoss completes any cleared wave. Keep it out of that branch
   // while the normal tick owns spawning, clearing and the inter-wave pause.
   const labBoss=this.labBoss;
   this.labBoss=null;
   try{super.tick(dt);}finally{this.labBoss=labBoss;}
   if(this.phase==='running'&&this.wave===RULES.waves&&!this.spawns.length&&!this.enemies.length){
    this.phase='won';this.emit('end',{won:true});
   }
  }
 }
 Object.assign(A,{Game,bossLabApproachFor,BOSS_LAB_APPROACH_RULES:RULES,BOSS_LAB_APPROACH_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
