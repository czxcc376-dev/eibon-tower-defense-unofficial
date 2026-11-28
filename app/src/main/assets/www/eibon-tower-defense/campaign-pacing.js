/* Authored campaign queues: teach declared mechanisms before mixing them. */
(function(root){
 'use strict';
 const A=root.EibonTD,{Game:Previous,ENEMIES:E,BOARD_ROWS:R}=A;
 if(A.CAMPAIGN_PACING_VERSION)return;
 const basic=new Set(['box','bill']);
 const heavy=kind=>['elite','armored'].includes(E[kind]?.rank);
 const combatKind=kind=>E[kind]&&!E[kind].boss&&!E[kind].fieldItem&&!E[kind].loot;
 const boundary=s=>E[s.kind].boss||E[s.kind].fieldItem||E[s.kind].rear||s.portalConvoyRole==='guard';
 const roles={multiplyC:'增殖练习',portalMaker:'错址小队',springParcel:'越障小队',rainman:'穿线小队',bandage:'再生练习',cursedBlade:'蓄力练习',chainAcolyte:'锁页练习',veilDoll:'牵引练习'};
 class Game extends Previous{
  // The old packet decorator uses absolute chapter indexes to add enemies.
  // Curriculum chapters own their final queue; other modes retain that path.
  withVanguards(plan,wave=this.wave){return this.chapter?.curriculum?plan:super.withVanguards(plan,wave);}
  campaignWavePlan(wave=this.wave){
   const s=this.chapter;if(!s?.curriculum)return null;
   const index=Math.max(0,wave-1),count=Math.max(0,Math.floor(s.counts?.[Math.min(index,s.counts.length-1)]??s.count??0));
   const declared=s.waveEnemies?.[index]||s.lesson?.enemies||s.encounters||[],pool=[...new Set(declared.filter(combatKind))],mechanisms=pool.filter(k=>!basic.has(k));
   const rawLanes=s.waveLanes?.[index]||s.lanes||[0,1,2,3,4],lanes=[...new Set(rawLanes.filter(l=>Number.isInteger(l)&&l>=0&&l<R))];if(!lanes.length)lanes.push(2);
   const budget=Math.max(0,Math.floor(s.waveHeavyBudget?.[index]??s.heavyBudget??2)),caps=s.waveCaps?.[index]||{},used={};
   const packetSize=Math.max(1,Math.min(4,s.packetSize??(wave===1?2:3))),plan=[];let specials=0,heavies=0;
   for(let i=0;i<count;i++){
    let kind=i%3===2?'bill':'box';
    if(mechanisms.length&&i>=2&&i%3!==0){
     const candidate=mechanisms[specials++%mechanisms.length],cap=Number.isFinite(caps[candidate])?Math.max(0,Math.floor(caps[candidate])):Infinity;
     if((used[candidate]||0)<cap&&(!heavy(candidate)||heavies<budget)){kind=candidate;if(heavy(kind))heavies++;}
    }
    used[kind]=(used[kind]||0)+1;
    plan.push({kind,lane:lanes[(Math.floor(i/packetSize)+index)%lanes.length],campaignPair:i%packetSize,curriculumSpawn:true});
   }
   if(s.curriculum.type==='boss'&&wave===this.maxWaves&&E[s.boss]?.boss)plan.splice(Math.min(2,plan.length),0,{kind:s.boss,lane:2,curriculumBoss:true});
   // Reuse the water routing and supplies, retaining one extra carrier per wave.
   let carrier=false;const routed=this.decorateFieldPlan(plan,s.space||null,wave).filter(spawn=>{
    if(!E[spawn.kind].fieldItem)return true;if(carrier)return false;carrier=true;return true;
   });
   return this.campaignPacketPlan(routed,wave);
  }
  campaignPacketPlan(plan,wave=this.wave){
   const s=this.chapter,space=s.space||null,packetSize=Math.max(1,Math.min(4,s.packetSize??(wave===1?2:3)));
   const baseGap=s.gaps?.[Math.min(Math.max(0,wave-1),s.gaps.length-1)]||3,intra=wave===1?1.3:1.15;
   const rest=Math.min(7.5,Math.max(4.8,baseGap*packetSize-intra*(packetSize-1)));
   let remaining=plan.map(p=>({...p}));
   if(remaining.some(p=>p.kind==='portalMaker')){
    remaining=this.preparePortalConvoys(remaining,wave);
    // A convoy may reposition an authored guard, but never invent a new kind.
    for(const p of remaining)if(p.portalReplaces){p.kind=p.portalReplaces;delete p.portalReplaces;}
   }
   const packets=[];let batchId=0;
   while(remaining.length){
    const lead=remaining.shift(),packet=[lead];
    if(lead.portalConvoyRole==='guard')while(remaining[0]?.portalConvoy===lead.portalConvoy)packet.push(remaining.shift());
    else if(!boundary(lead)){
     const limit=Math.min(remaining.length,packetSize*2);let scanned=0;
     for(let i=0;i<remaining.length&&packet.length<packetSize&&scanned<limit;){
      const next=remaining[i];if(boundary(next))break;scanned++;
      if(next.lane===lead.lane){packet.push(next);remaining.splice(i,1);}else i++;
     }
     while(packet.length<packetSize&&remaining.length&&!boundary(remaining[0]))packet.push(remaining.shift());
    }
    const featured=packet.find(p=>roles[p.kind]),label=packet.some(p=>p.portalConvoy)?'护卫 · 门匠 · 过门小队':E[lead.kind].frontliner?'装甲练习':featured?roles[featured.kind]:packet.some(p=>E[p.kind].air)?'空中练习':packet.some(p=>E[p.kind].aquatic)?'水路练习':new Set(packet.map(p=>p.lane)).size>1?'双路小队':'街头小队';
    packet.forEach((p,i)=>Object.assign(p,{rhythmBatch:batchId,rhythmIndex:i,rhythmDelay:i?(p.portalConvoyRole==='maker'?2.2:p.portalConvoyRole==='follower'?1.1:intra):batchId?rest:0,rhythmRole:label,rhythmLead:i===0,rhythmSpace:space}));
    if(boundary(lead)&&!lead.portalConvoy)packet[0].rhythmDelay=E[lead.kind].boss?3:E[lead.kind].fieldItem?1.4:3;
    packets.push(packet);batchId++;
   }
   const result=packets.flat();
   for(let i=1;i<result.length;i++){
    const prior=E[result[i-1].kind];if(prior.boss)result[i].rhythmDelay=Math.max(result[i].rhythmDelay,5.5);else if(prior.fieldItem||prior.rear)result[i].rhythmDelay=Math.min(result[i].rhythmDelay,2.5);
   }
   return result;
  }
  beginWave(){
   const before=this.wave;super.beginWave();if(this.wave===before||!this.chapter?.curriculum)return;
   this.spawns=this.campaignWavePlan(this.wave);this.bossWave=this.spawns.some(s=>E[s.kind].boss);this.regularWave=!this.bossWave;this.spawnTimer=this.wave===1?9:3;this.wavePacketSize=1;
   this.rhythmWave={wave:this.wave,batches:new Set(this.spawns.map(s=>s.rhythmBatch)).size,arrived:0,current:null};
   const step=this.chapter.curriculum.steps?.find(s=>s.wave===this.wave),intro=step?[step.title,step.tip].filter(Boolean).join(' · '):this.chapter.intro;
   this.waveHint=(this.bossWave?'首领实战 · ':this.wave===this.maxWaves?'最后一波 · ':'')+(intro||'守住来路，观察本关机制。');
   this.emit('campaignWavePlan',{stage:this.chapter.id,wave:this.wave,boss:this.bossWave,count:this.spawns.length});
  }
 }
 Object.assign(A,{Game,CAMPAIGN_PACING_VERSION:1});
})(typeof window!=='undefined'?window:globalThis);
