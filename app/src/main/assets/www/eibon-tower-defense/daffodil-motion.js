/* Daffodil sword phrasing. Read-only presentation, driven by real hits and cooldowns. */
(function(root){
  'use strict';
  const renderer=root.EibonRemaster;if(!renderer)return;
  const previous=renderer.entityFrame,states=new WeakMap(),clamp=v=>Math.max(0,Math.min(1,v));
  function nearbyTarget(game,u){
    if(!game?.enemies||!game.attackDistance)return false;
    const range=root.EibonTD?.UNITS.daffodil.range||1.3;
    return game.enemies.some(e=>e.hp>0&&e.x>=u.x-.35&&Math.abs(e.lane-u.lane)<.5&&(!game.targetable||game.targetable(e,u))&&game.attackDistance(e,u)<=range);
  }
  function frame(u,time,options){
    const id=renderer.unitId(u,time),definition=renderer.manifest.variants[id];if(!definition)return null;
    const game=root.EibonUI?.getGame(),frozen=options.frozen||u.sleepUntil>time||u.frozenUntil>time||game?.freezeUntil>time||game?.isLaneFrozen?.(u.lane);
    let s=states.get(u);
    if(!s||time<s.lastTime){s={lastTime:time,clock:0,hit:null,strikeAt:null,prepare:0,frame:null,phase:'idle'};states.set(u,s);}
    const dt=Math.max(0,time-s.lastTime);s.lastTime=time;if(!frozen)s.clock+=dt;
    if(options.reduced){
      s.hit=u.duelLastHit??null;s.strikeAt=null;s.prepare=0;s.phase='reduced';
      return s.frame=renderer.frameFor(id,'idle',0,0,4);
    }
    if(frozen&&s.frame&&s.frame.id===id){const image=renderer.request(s.frame.clip,4);return image?{...s.frame,image}:null;}
    const hit=Number.isFinite(u.duelLastHit)?u.duelLastHit:null;
    if(hit!==null&&hit!==s.hit){
      s.hit=hit;s.finisher=u.rank===3&&(u.attackCount||0)>0&&u.attackCount%3===0;
      // First contact has no preceding cast, so start at contact. Subsequent
      // strikes have already shown the ready-to-cut poses before the real hit.
      s.strikeAt=s.clock-Math.max(0,time-hit);s.prepare=0;
      const interval=Math.max(.5,u.timer||1.05),available=Math.max(.34,interval-.22);
      s.total=Math.min(s.finisher?.55:.46,available);
    }
    let pose=0,action='idle';const age=s.strikeAt===null?Infinity:s.clock-s.strikeAt;
    if(age>=0&&age<s.total){
      action='attack';const contact=s.finisher?.12:.09;
      if(age<contact){pose=4+4*clamp(age/contact);s.phase='contact';}
      else{const q=clamp((age-contact)/(s.total-contact));pose=8+7*(1-Math.pow(1-q,1.35));s.phase='recover';}
    }else{
      s.strikeAt=null;
      const ready=!(u.confusedUntil>time)&&u.timer<=.18&&nearbyTarget(game,u);
      const wanted=ready?3.8*clamp(1-u.timer/.18):0;
      // If the target vanishes during preparation, lower the blade smoothly.
      s.prepare=ready?wanted:Math.max(0,s.prepare-dt*30);
      if(s.prepare>0){pose=s.prepare;action='attack';s.phase=ready?'prepare':'cancel';}
      else{s.phase='idle';}
    }
    // The third-hit link keeps the same body sheet and stance; its existing
    // Canhong effect carries the extra hit. Incoming damage cannot restart it.
    const clip=definition.clips[action]||definition.clips.attack;
    const progress=action==='attack'?(pose+.001)/clip.frames:null;
    const result=renderer.frameFor(id,action,action==='idle'?s.clock:0,progress,4);
    if(result){result.daffodilMotion={phase:s.phase,pose,finisher:!!s.finisher,hit:s.hit};s.frame=result;}
    return result;
  }
  renderer.entityFrame=function(team,u,time,options={}){
    return team==='hero'&&u.kind==='daffodil'?frame(u,time,options):previous(team,u,time,options);
  };
  root.EibonDaffodilMotion={inspect:u=>{const s=states.get(u);return s?{phase:s.phase,clock:s.clock,hit:s.hit,pose:s.frame?.daffodilMotion?.pose,index:s.frame?.index,action:s.frame?.action,finisher:!!s.finisher}:null;}};
})(window);
