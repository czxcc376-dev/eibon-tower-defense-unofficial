(function(root){
  'use strict';
  const KEY='eibon.opening-coach.v1';
  let ui,panel,active=false,guided=false,run=null,step=-1,target=null,finished=false,cue,cueUntil=0,priorLanes=[],lastWave=0;
  try{finished=localStorage.getItem(KEY)==='done';}catch{}
  const $=s=>document.querySelector(s);
  function waveRail(g,current=0){
    const rail=document.createElement('div');rail.className='mission-wave-rail';rail.setAttribute('aria-label',`${g.maxWaves}波，最后一波${g.chapter.counts.at(-1)}名敌人${g.chapter.boss?'，另有首领':''}`);
    for(let n=1;n<=g.maxWaves;n++){const item=document.createElement('span');item.className=(n===g.maxWaves?'last ':'')+(n<current?'done':n===current?'current':'');item.textContent=n===g.maxWaves?'终波':String(n).padStart(2,'0');rail.append(item);}return rail;
  }
  function briefing(g){
    panel.dataset.kind=guided?'guide':'briefing';$('#coach-mission-number').textContent=String(g.stageIndex+1).padStart(2,'0');
    const art=$('#coach-portrait'),kind=g.chapter.trial?.[0]||g.chapter.lesson?.partners?.[0]||'mint';
    art.src=ui.portrait(kind);art.alt=root.EibonTD.UNITS[kind].name;
    $('#coach-portrait-name').textContent=root.EibonTD.UNITS[kind].name+' · 本关同行';
    $('#coach-route').replaceChildren(waveRail(g));
    $('#coach-budget').textContent=g.money+' 方斯';
    $('#coach-final-count').textContent=g.chapter.counts.at(-1)+(g.chapter.boss?' + 首领':' 名');
    $('#coach-objective').textContent=g.chapter.boss?'收容 '+root.EibonTD.ENEMIES[g.chapter.boss].name:'守住全部 '+g.maxWaves+' 波';
  }
  function clearFocus(){for(const card of document.querySelectorAll('.coach-card'))card.classList.remove('coach-card');target=null;}
  function finish(){active=false;clearFocus();panel.hidden=true;if(guided){finished=true;try{localStorage.setItem(KEY,'done');}catch{}}ui.select(null);ui.toast('开始营业 · '+Math.ceil(ui.getGame().spawnTimer)+'秒后异象到达');$('#game').focus({preventScroll:true});}
  function init(bridge){
    ui=bridge;panel=document.createElement('aside');panel.id='campaign-coach';panel.hidden=true;panel.setAttribute('aria-label','开局指导');
    panel.innerHTML='<div class="coach-paper-rule" aria-hidden="true"></div><span id="coach-mission-number" aria-hidden="true"></span><div class="coach-heading"><small id="coach-step"></small><strong id="coach-title"></strong></div><div class="coach-briefing-meta"><div><span>起始预算</span><b id="coach-budget"></b></div><div><span>最后一波</span><b id="coach-final-count"></b></div></div><div id="coach-route"></div><div class="coach-copy-row"><figure><img id="coach-portrait" alt=""><figcaption id="coach-portrait-name"></figcaption></figure><p id="coach-copy" aria-live="polite" tabindex="0" aria-label="本关提示"></p></div><div id="coach-objective"></div><div class="coach-actions"><button id="coach-start">开始营业 <span aria-hidden="true">→</span></button><button id="coach-skip">跳过引导</button><span class="coach-held">整备中 · 时间暂停</span></div>';
    $('#stage').append(panel);$('#coach-start').onclick=finish;$('#coach-skip').onclick=finish;
    cue=document.createElement('div');cue.id='campaign-wave-cue';cue.hidden=true;cue.setAttribute('role','status');$('#stage').append(cue);
    const replay=document.createElement('button');replay.id='replay-opening';replay.className='text-button';replay.textContent='重看开局引导';replay.onclick=()=>{finished=false;try{localStorage.removeItem(KEY);}catch{}$('#close-settings').click();ui.newGame('campaign',0);};$('#settings-note').before(replay);
  }
  function begin(g){
    if(!panel)return;run=g;step=-1;lastWave=0;priorLanes=[];cueUntil=0;cue.hidden=true;active=!!g.chapter;guided=active&&g.stageIndex===0&&!finished&&['chiz','mint','adler'].every(k=>g.deck.includes(k));clearFocus();
    panel.hidden=!active;if(!active)return;
    briefing(g);
    $('#coach-skip').hidden=!guided;$('#coach-start').hidden=guided;
    if(!guided){$('#coach-step').textContent=`第 ${g.stageIndex+1} 关 · ${g.chapter.rhythm} / 战前准备`;
      $('#coach-title').textContent=g.chapter.name;$('#coach-copy').textContent=g.chapter.intro;}
    root.EibonCampaignGuidance?.briefing(g,{guided,ui});update(g);
  }
  function update(g,dt=0){
    if(!panel)return false;if(run!==g){active=false;clearFocus();}
    const visible=active&&!ui.isMenu()&&g.phase==='running';panel.hidden=!visible;
    if(!active&&g===run&&g.chapter&&g.phase==='running'&&!ui.isMenu()&&g.wave!==lastWave){
      const lanes=[...new Set(g.spawns.filter(e=>!root.EibonTD.ENEMIES[e.kind]?.fieldItem).map(e=>e.lane))].sort(),fresh=lanes.filter(l=>!priorLanes.includes(l));
      cue.replaceChildren();const final=g.wave===g.maxWaves;cue.classList.toggle('final-wave',final);
      const heading=document.createElement('strong'),detail=document.createElement('span'),tag=document.createElement('small');tag.textContent=final?'最后一波':'来路更新';heading.textContent=final?'最后一波 · 守住这一班':`第 ${g.wave} / ${g.maxWaves} 波`;
      detail.textContent=final?`${g.chapter.counts.at(-1)}名敌人${g.chapter.boss?'与首领到来 · 留意技能预警':'来袭 · 守住全部来路'}`:lastWave&&fresh.length?'新增第 '+fresh.map(l=>l+1).join('、')+' 路 · 及时补防':'来路 '+lanes.map(l=>l+1).join(' / ')+' · 守住阵线';
      const lesson=root.EibonCampaignGuidance?.wave(g);cue.dataset.lesson=String(!!lesson);
      if(lesson){tag.textContent=final?'终波练习':'本波练习';heading.textContent=`第 ${g.wave} / ${g.maxWaves} 波 · ${lesson.title}`;detail.textContent=lesson.tip;}
      cue.append(tag,heading,detail,waveRail(g,g.wave));cueUntil=g.time+(lesson?6:final?5:3.6);priorLanes=lanes;lastWave=g.wave;
    }
    cue.hidden=active||ui.isMenu()||g.phase!=='running'||g.time>=cueUntil;
    if(!visible)return false;
    // The preparation hold stops combat, income and cooldowns. Cosmetic landing
    // motion still settles so a deployed colleague does not hover in midair.
    for(const u of g.units)u.born=Math.max(0,(u.born||0)-dt);
    for(const f of g.effects)if(f.kind==='landing')f.ttl=Math.max(0,f.ttl-dt);
    g.effects=g.effects.filter(f=>f.ttl>0);
    if(guided){
      const worker=g.units.find(u=>u.kind==='chiz'&&u.hp>0),shooter=g.units.find(u=>u.kind==='mint'&&u.hp>0&&u.col<10),guard=shooter&&g.units.find(u=>u.kind==='adler'&&u.hp>0&&u.lane===shooter.lane&&u.col===shooter.col+1);
      const next=!worker?0:!shooter?1:!guard?2:3;
      if(step!==next){step=next;clearFocus();const kind=['chiz','mint','adler'][step];
        const cells=[{lane:1,col:0},{lane:1,col:3},shooter?{lane:shooter.lane,col:shooter.col+1}:null];target=cells[step]||null;
        $('#coach-step').textContent=step<3?`开局练习 ${step+1} / 3 · 敌人等待中`:'布阵完成 · 准备营业';
        $('#coach-title').textContent=['先安排收入','再守住来路','管家挡在前面','开门前再记住这几件事'][step];
        $('#coach-copy').textContent=['点击小吱，再点亮起的格子。小吱持续产出方斯，点击票据或按 C 收取。','点击薄荷，再点亮格。敌人从右往左来，射手放在后方更安全。','点击阿德勒，放在薄荷右侧一格挡住来路。金色护盾只保护阿德勒本人，后排仍需留意技能预警。','另一条来路也需要火力。相同角色叠到原格可升级；铲子撤回返还一半投入。阿德勒三叠可吸引首领起手索敌，已锁定落点不会转移；碎盾后10秒恢复。'][step];
        $('#coach-start').hidden=step!==3;
        if(kind){ui.select(kind);$(`.unit-card[data-kind="${kind}"]`)?.classList.add('coach-card');$('#coach-portrait').src=ui.portrait(kind);$('#coach-portrait').alt=root.EibonTD.UNITS[kind].name;$('#coach-portrait-name').textContent=root.EibonTD.UNITS[kind].name;}
      }
      // Never trap a player who chose a different formation or spent the budget.
      if(step<3&&g.money<root.EibonTD.UNITS[['chiz','mint','adler'][step]].cost&&!$('#coach-copy').textContent.includes('方斯不足时'))$('#coach-copy').textContent+=' 方斯不足时可撤回调整，也可跳过引导继续营业。';
    }
    return true;
  }
  function drawBoard(c,g,p,{paintArea,reducedMotion}){
    if(active&&guided&&target&&g===run){const {lane,col}=target;paintArea(col,col+1,lane,lane+1,'#f5d98b38','#e2bd69',2.5);const a=p.point(col+.5,lane+.5);c.save();c.fillStyle='#fff7d9';c.strokeStyle='#8f7040';c.lineWidth=2;c.beginPath();c.arc(a.x,a.y,10,0,Math.PI*2);c.fill();c.stroke();c.restore();}
    for(const u of g.units){if(u.kind!=='adler'||u.hp<=0||u.shield<=0||u===g.heldUnit)continue;
      const emphasis=ui.getSelected()==='adler'||u.shieldFlash>0;
      paintArea(u.col,u.col+1,u.lane,u.lane+1,emphasis?'#dbb66423':'#dbb6640c',emphasis?'#d5af62bb':'#d5af623e',emphasis?1.6:1);
    }
  }
  function drawShield(c,g,u,{x,y,h,CW,CH,reducedMotion}){
    if(u.kind!=='adler'||u.hp<=0)return;
    const capacity=(root.EibonTD.ADLER_BRACING?.shield||[0,140,200,260])[root.EibonTD.effectiveRank?.(u)||u.rank||1],ratio=Math.min(1,(u.shield||0)/capacity),hit=Math.min(1,(u.shieldFlash||0)/.28);
    c.save();c.lineJoin='round';
    if(ratio>0){
      const pulse=reducedMotion?0:Math.sin(g.time*2+u.id)*.06,unfold=reducedMotion||active?1:Math.min(1,.35+(g.time-(u.shieldRaisedAt??-10))/.4),xx=x+CW*.25,yy=y-h*.44,w=CW*.24*unfold,hh=h*.43;
      const shape=()=>{c.beginPath();c.moveTo(xx,yy-hh);c.lineTo(xx+w,yy-hh*.66);c.lineTo(xx+w*.83,yy+hh*.36);c.quadraticCurveTo(xx+w*.55,yy+hh*.8,xx,yy+hh);c.quadraticCurveTo(xx-w*.55,yy+hh*.8,xx-w*.83,yy+hh*.36);c.lineTo(xx-w,yy-hh*.66);c.closePath();};
      c.globalAlpha=.64+pulse+hit*.28;c.fillStyle=hit?'#ffd97875':'#efd29a16';c.strokeStyle=hit?'#fff0ad':ratio<.25?'#c99360':'#e1c27e';c.lineWidth=1.5+hit*3.6;shape();c.fill();c.stroke();
      if(hit>0){
        // The impact lights only the shield face. Its sweep is driven by the
        // combat timer, so pausing holds the same highlight frame.
        const progress=1-hit,sweepY=yy-hh+progress*hh*2;
        c.save();shape();c.clip();c.globalAlpha=hit*.76;c.fillStyle='#ffe9a7';c.beginPath();c.moveTo(xx-w*1.5,sweepY-hh*.25);c.lineTo(xx+w*1.5,sweepY-hh*.6);c.lineTo(xx+w*1.5,sweepY-hh*.2);c.lineTo(xx-w*1.5,sweepY+hh*.15);c.closePath();c.fill();c.restore();
        c.save();c.translate(xx,yy);c.scale(1+progress*.22,1+progress*.12);c.translate(-xx,-yy);c.globalAlpha=hit*.55;c.strokeStyle='#f2c878';c.lineWidth=1.6;shape();c.stroke();c.restore();
        if(!reducedMotion){c.globalAlpha=hit*.85;c.strokeStyle='#ffe3a0';c.lineWidth=1.8;for(let i=0;i<3;i++){const a=(i-1)*.55,reach=w*(1.06+progress*.6),ray=w*(.15+hit*.12);c.beginPath();c.moveTo(xx+Math.cos(a)*reach,yy+Math.sin(a)*hh);c.lineTo(xx+Math.cos(a)*(reach+ray),yy+Math.sin(a)*(hh+ray));c.stroke();}}
      }
      c.globalAlpha=.35+hit*.5;c.strokeStyle='#fff5cf';c.lineWidth=1+hit;c.beginPath();c.moveTo(xx,yy-hh*.6);c.lineTo(xx,yy+hh*.58);c.moveTo(xx-w*.5,yy);c.lineTo(xx+w*.5,yy);c.stroke();
      c.globalAlpha=1;c.fillStyle='#594c34';c.font='700 10px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillText('盾 '+Math.ceil(u.shield),x,y+CH*.16);
    }else{
      const left=Math.max(0,(u.shieldReadyAt||0)-g.time),broken=g.time-(u.shieldBrokenAt??-100);
      if(!reducedMotion&&broken<.65){c.strokeStyle='#ecd3a0';c.lineWidth=2;c.globalAlpha=1-broken/.65;for(let i=0;i<6;i++){const a=i*Math.PI/3,r=12+broken*28,xx=x+CW*.22+Math.cos(a)*r,yy=y-h*.45+Math.sin(a)*r;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+Math.cos(a+.7)*8,yy+Math.sin(a+.7)*8);c.stroke();}}
      c.globalAlpha=1;c.font='700 10px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillStyle='#756754';c.fillText(left>0?'护盾恢复 '+Math.ceil(left)+'s':g.skillReady(u)?'护盾重整':'护盾受限',x,y+CH*.16);
      c.strokeStyle='#cfbb8b';c.lineWidth=2;c.beginPath();c.arc(x+CW*.25,y-h*.44,9,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.02,1-left/10));c.stroke();
    }
    c.restore();
  }
  function result(g,progress,won){
    root.EibonCampaignGuidance?.result(g,progress,won);$('#campaign-clear-path')?.remove();if(!g.chapter||!won)return;
    const path=document.createElement('div');path.id='campaign-clear-path';path.setAttribute('aria-label',`主线已完成${progress.cleared}关，共${root.EibonTD.CAMPAIGN.length}关`);
    const title=document.createElement('strong');title.textContent=progress.cleared===root.EibonTD.CAMPAIGN.length?'主线全勤 · 每一班都守住了':`值班记录 · ${String(progress.cleared).padStart(2,'0')} / ${root.EibonTD.CAMPAIGN.length}`;path.append(title);
    const rail=document.createElement('div');for(let i=0;i<root.EibonTD.CAMPAIGN.length;i++){const mark=document.createElement('i');mark.className=(i<progress.cleared?'cleared ':'')+(i===g.stageIndex?'just-cleared':'');mark.setAttribute('aria-hidden','true');rail.append(mark);}path.append(rail);$('.result-panel').append(path);
  }
  root.EibonMainline={init,begin,update,drawBoard,drawShield,result,inspect:()=>({active,guided,step,target})};
})(typeof window!=='undefined'?window:globalThis);
