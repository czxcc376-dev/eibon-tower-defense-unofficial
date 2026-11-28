/* Approved premium presentation. All game facts and artwork come from the running game. */
(function(root){
  'use strict';
  const A=root.EibonTD,previous=root.EibonEvolutionUI,$=s=>document.querySelector(s);
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(name,cls='')=>`<img class="${cls}" src="assets/ui-icons/${name}.svg" alt="">`;
  const attr=id=>`<span class="premium-attribute"><img src="assets/attributes/${id}.webp" alt="">${escape(A.ATTRIBUTES[id].name)}</span>`;
  let ui,chapterPage=0,chapterSelected=0,guideKind='mint',reactionId='genesis',lastBoss='';
  const laneSignatures=Array(5).fill(''),laneNodes=[];
  const portraitPath=kind=>root.EibonCastPortraits.path(kind)||ui.portrait(kind);
  const ornament=(name,cls)=>`<img class="${cls}" src="assets/premium-ui-v1/${name}.png" alt="" aria-hidden="true" draggable="false">`;
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const reduceMotion=()=>document.body.classList.contains('reduce-motion')||motionPreference.matches;
  let sceneTransition=null,applyingScene=false;
  const sceneButtons='#start-shift';
  function transition(commit,label='伊波恩 · 换班'){
    if(label!=='准备出勤'||applyingScene||reduceMotion()||!ui?.getReady())return false;
    if(sceneTransition)return true;
    const state={finish:()=>{},onReveal:null,revealStarted:false};sceneTransition=state;
    const controller=root.EibonSceneTransition.create({label,
      commit(){applyingScene=true;try{commit();}finally{applyingScene=false;}},
      onReady(){state.revealStarted=true;state.onReveal?.();},
      onFinish(){if(sceneTransition===state)sceneTransition=null;if(!state.revealStarted)state.onReveal?.();}
    });
    state.finish=()=>controller?.finish();
    return true;
  }
  function actionContents(label){return `<span class="action-label">${escape(label)}</span>${icon('play-filled','action-icon')}${ornament('gold-spark','action-glint')}${ornament('slash-accent','action-stripes')}<span class="action-sheen" aria-hidden="true"></span>`;}
  function clickFeedback(button,event){
    if(document.body.classList.contains('reduce-motion'))return;
    const restingScale=getComputedStyle(button).scale==='none'?'1':getComputedStyle(button).scale;
    button.animate([{scale:restingScale},{scale:'.955',offset:.25},{scale:'1.045',offset:.63},{scale:restingScale}],{duration:340,easing:'cubic-bezier(.22,.8,.25,1)'});
    const app=$('.app'),bounds=app.getBoundingClientRect(),b=button.getBoundingClientRect();
    const spark=document.createElement('span');spark.className='premium-click-spark';spark.setAttribute('aria-hidden','true');
    const x=event.detail===0?b.right-18:event.clientX,y=event.detail===0?b.top+18:event.clientY;
    spark.style.left=(x-bounds.left)*app.clientWidth/bounds.width+'px';
    spark.style.top=(y-bounds.top)*app.clientHeight/bounds.height+'px';app.append(spark);
    spark.addEventListener('animationend',()=>spark.remove(),{once:true});
    spark.addEventListener('animationcancel',()=>spark.remove(),{once:true});
  }
  function setupHome(){
    $('#menu-title img').src='assets/premium-ui-v1/title.png';
    $('.campaign-heading>img').src='assets/premium-ui-v1/title.png';
    $('#quick-start-button').innerHTML=actionContents('开始值班');
    $('#day-button').innerHTML=`<b class="pop-button-content">${icon('book','mode-symbol')}<span>主线冒险</span><small aria-label="主线通关进度"></small>${ornament('gold-spark','mode-glint')}${ornament('slash-accent','mode-stripes')}</b>`;
    $('#endless-button').innerHTML=`<b class="pop-button-content">${icon('infinity','mode-symbol')}<span>无尽加班</span>${ornament('gold-spark','mode-glint')}${ornament('slash-accent','mode-stripes')}</b>`;
    $('#start-shift').innerHTML=actionContents('开始值班');
    $('#resume-button').innerHTML=actionContents('继续值班');
    $('#campaign-endless-button').innerHTML=actionContents('无尽加班');
    $('#recommended-deck').innerHTML=icon('users')+'推荐阵容';
    const pauseClose=document.createElement('button');pauseClose.id='premium-pause-close';pauseClose.className='close-button';pauseClose.setAttribute('aria-label','继续值班');pauseClose.innerHTML=icon('close');pauseClose.onclick=()=>$('#resume-button').click();$('.pause-panel').append(pauseClose);
    const pauseBadge=document.createElement('div');pauseBadge.className='pause-emblem';pauseBadge.innerHTML=icon('pause');pauseBadge.setAttribute('aria-hidden','true');$('.pause-panel').prepend(pauseBadge);
  }
  function setupBattle(){
    const location=document.createElement('button');location.id='premium-location';location.title='伊波恩门前 · 返回主菜单';location.innerHTML=icon('home')+'<span>伊波恩门前</span>';location.onclick=()=>ui.home();$('.dashboard').prepend(location);
    const bossIcon=document.createElement('img');bossIcon.id='premium-boss-icon';bossIcon.alt='';$('#boss-meter').prepend(bossIcon);
    $('#supply-button').innerHTML=`<span class="tool-art">${icon('shopping-bag','tool-symbol')}</span><span class="tool-caption"><strong>补给</strong></span>`;
    const laneRoot=$('#lane-buffs');laneRoot.replaceChildren();laneRoot.setAttribute('aria-label','各路环合：配队就绪与实际触发状态');
    for(let lane=0;lane<5;lane++){
      const b=document.createElement('button');b.className='premium-lane';b.hidden=true;b.dataset.lane=lane;
      b.onclick=()=>openReaction(b.dataset.reaction);laneRoot.append(b);laneNodes.push(b);
    }
  }
  function lanes(game,projection,menuOpen,view){
    if(!ui||!projection)return;
    const states=root.EibonPremiumModel.laneReactions(game,A.REACTIONS);
    $('#lane-buffs').hidden=menuOpen;
    for(const state of states){
      const b=laneNodes[state.lane],active=state.reactions.filter(r=>r.remaining>0);
      const guard=projection.guardPoint(state.lane);
      const displayScale=$('.app').clientWidth/view.width;
      b.style.left=(guard.x*displayScale+26)+'px';b.style.top=(guard.y*displayScale-(active.length*24-3)/2)+'px';
      b.hidden=menuOpen||active.length===0;
      if(!active.length){laneSignatures[state.lane]='';continue;}
      const chosen=active[0],r=A.REACTIONS.find(r=>r.id===chosen.id);
      const signature=active.map(r=>r.id).join('|');
      if(laneSignatures[state.lane]!==signature){
        laneSignatures[state.lane]=signature;b.dataset.reaction=chosen.id;
        b.innerHTML=active.map(v=>{const reaction=A.REACTIONS.find(r=>r.id===v.id);return `<img src="assets/reaction-icons-premium/${v.id}.svg" alt="${reaction.name}">`;}).join('');
        b.classList.add('is-active');
      }
      b.title=active.map(v=>A.REACTIONS.find(r=>r.id===v.id).name+' · '+Math.ceil(v.remaining)+'秒').join('；');
      b.setAttribute('aria-label','第 '+(state.lane+1)+' 路 '+b.title);

    }
  }
  function openReaction(id){
    if($('#guide').hidden)$('#battle-rules-button').click();
    $('[data-guide-tab="reactions"]').click();selectReaction(id||'genesis');
  }
  function setupCampaign(){
    const detail=document.createElement('aside');detail.id='premium-chapter-detail';detail.className='premium-panel';detail.setAttribute('aria-live','polite');
    $('#chapter-list').after(detail);
    const pager=document.createElement('nav');pager.className='chapter-pagination';pager.setAttribute('aria-label','关卡分页');pager.innerHTML=`<button id="chapter-prev" aria-label="上一页关卡">${icon('arrow-left')}</button><span id="chapter-page-label"></span><button id="chapter-next" aria-label="下一页关卡">${icon('arrow-right')}</button>`;
    $('.campaign-footer').prepend(pager);
    $('#chapter-prev').onclick=()=>setChapterPage(chapterPage-1);
    $('#chapter-next').onclick=()=>setChapterPage(chapterPage+1);
  }
  function campaign(){
    if(!ui)return;
    const nodes=[...$('#chapter-list').children];if(!nodes.length)return;
    chapterSelected=Math.min(ui.getProgress().cleared,A.CAMPAIGN.length-1);
    nodes.forEach((b,i)=>{
      const stage=A.CAMPAIGN[i],keys=[...A.rewardsFor(stage),...(stage.lesson?.partners||[]),...(stage.trial||[])].filter(k=>A.UNITS[k]);
      const completed=ui.getProgress().completed?.includes(stage.id),locked=(b.disabled||b.dataset.locked==='true')&&!completed&&i>ui.getProgress().cleared;
      b.dataset.locked=String(locked);b.disabled=false;b.classList.toggle('cleared',i<ui.getProgress().cleared||!!completed);
      const kind=keys[0]||['chiz','adler','mint','requiem','iroi','xun'][i%6];
      const art=document.createElement('img');art.className='chapter-portrait';art.src=ui.portrait(kind);art.alt='';b.prepend(art);
      b.insertAdjacentHTML('beforeend',ornament('slash-accent','chapter-decoration')+`<span class="chapter-wave">${stage.waves} 波 · ${escape(stage.rhythm||'挑战')}</span>`);
      b.dataset.previewKind=kind;b.querySelector('small').innerHTML=icon(b.classList.contains('cleared')?'check':locked?'lock':'play')+`<span>${b.classList.contains('cleared')?'已完成':locked?'查看课程':b.classList.contains('current')?'当前关卡':'开始挑战'}</span>`;
      b.onclick=()=>selectChapter(i);
    });
    root.EibonCampaignGuidance?.map(ui);setChapterPage(Math.floor(chapterSelected/6));selectChapter(chapterSelected);
  }
  function setChapterPage(page){
    chapterPage=Math.max(0,Math.min(Math.ceil(A.CAMPAIGN.length/6)-1,page));
    [...$('#chapter-list').children].forEach((b,i)=>{b.hidden=Math.floor(i/6)!==chapterPage;});
    $('#chapter-page-label').textContent=`关卡 ${String(chapterPage*6+1).padStart(2,'0')}—${String(Math.min(A.CAMPAIGN.length,(chapterPage+1)*6)).padStart(2,'0')}`;
    $('#chapter-prev').disabled=chapterPage===0;$('#chapter-next').disabled=(chapterPage+1)*6>=A.CAMPAIGN.length;
    if(Math.floor(chapterSelected/6)!==chapterPage)selectChapter(chapterPage*6);
  }
  function selectChapter(index){
    chapterSelected=index;const stage=A.CAMPAIGN[index],button=$(`#chapter-list [data-chapter="${index}"]`),locked=button.dataset.locked==='true';
    for(const b of $('#chapter-list').children){b.classList.toggle('previewed',Number(b.dataset.chapter)===index);b.setAttribute('aria-pressed',String(Number(b.dataset.chapter)===index));}
    const recruits=A.rewardsFor(stage),partners=[...new Set([button.dataset.previewKind,...(stage.lesson?.partners||[]),...(stage.trial||[])])].filter(k=>A.UNITS[k]).slice(0,3);
    const description=stage.lesson?.tip||stage.intro;
    $('#premium-chapter-detail').innerHTML=`<header><span>${String(index+1).padStart(2,'0')}</span><h3>${escape(stage.name)}</h3></header><div class="chapter-preview-art">${partners.map(k=>`<img src="${ui.portrait(k)}" alt="${escape(A.UNITS[k].name)}">`).join('')}</div><p>${escape(description)}</p><div class="chapter-facts"><span>${icon('infinity')}${stage.waves} 波</span><span>${icon('users')}${escape(recruits.length?recruits.map(k=>A.UNITS[k].name).join('、'):'无新招募')}</span></div><button class="premium-action" id="premium-chapter-start" ${locked?'disabled':''}>${actionContents(locked?'尚未开放':'开始值班')}</button>`;
    root.EibonCampaignGuidance?.chapter(stage,index,{progress:ui.getProgress(),button});
    $('#premium-chapter-start').onclick=()=>ui.newGame('campaign',chapterSelected);
  }
  function setupArchive(){
    $('#guide-roster').replaceChildren();
    const nav=document.createElement('nav');nav.className='archive-roster-nav premium-panel';nav.setAttribute('aria-label','同事列表');
    for(const kind of A.ORDER){const b=document.createElement('button');b.dataset.archiveKind=kind;b.innerHTML=`<img src="${ui.portrait(kind)}" alt=""><span>${escape(A.UNITS[kind].name)}</span>`;b.onclick=()=>selectGuide(kind);nav.append(b);}
    const hero=document.createElement('div');hero.className='archive-hero';hero.innerHTML='<div class="cast-showcase"><img id="archive-portrait" alt=""><span class="cast-index" id="archive-portrait-index"></span><span class="cast-stamp" aria-hidden="true">伊波恩 · 同事档案</span></div><h3 id="archive-name"></h3><div id="archive-role"></div>';
    const detail=document.createElement('section');detail.id='archive-detail';detail.setAttribute('aria-live','polite');$('#guide-roster').append(nav,hero,detail);
    selectGuide(A.ORDER.includes('mint')?'mint':A.ORDER[0]);
    const reactions=$('#guide-reactions');reactions.replaceChildren();
    const reactionNav=document.createElement('nav');reactionNav.className='reaction-nav premium-panel';reactionNav.setAttribute('aria-label','八种环合反应');
    for(const r of A.REACTIONS){const b=document.createElement('button');b.dataset.reactionChoice=r.id;b.innerHTML=`<strong>${r.name}</strong><span>${r.attrs.map(attr).join('<i aria-hidden="true">+</i>')}</span>`;b.onclick=()=>selectReaction(r.id);reactionNav.append(b);}
    const reactionDetail=document.createElement('section');reactionDetail.id='reaction-detail';reactionDetail.className='premium-panel';reactionDetail.setAttribute('aria-live','polite');reactions.append(reactionNav,reactionDetail);selectReaction('genesis');
    for(const tab of document.querySelectorAll('[data-guide-tab]'))tab.addEventListener('click',()=>{
      const titles={basics:'伊波恩值班手册',roster:'同事图鉴',reactions:'环合反应',bosses:'异象档案'};
      $('#guide-title').textContent=titles[tab.dataset.guideTab];
      if(tab.dataset.guideTab==='roster')selectGuide(guideKind);
    });
  }
  function selectGuide(kind){
    guideKind=kind;const d=A.UNITS[kind];
    for(const b of document.querySelectorAll('[data-archive-kind]'))b.setAttribute('aria-pressed',String(b.dataset.archiveKind===kind));
    const image=$('#archive-portrait');image.src=portraitPath(kind);image.alt=d.name;image.onerror=()=>{image.onerror=null;image.src=ui.portrait(kind);};
    $('#archive-portrait-index').textContent=String(A.ORDER.indexOf(kind)+1).padStart(2,'0');
    $('#archive-name').textContent=d.name;$('#archive-role').innerHTML=attr(d.attribute)+`<span>${escape(d.role)}</span>`;
    const stats=[['部署费用',d.cost,'方斯','fons'],['冷却',d.cooldown,'秒','clock'],['射程',d.range??'—',d.range?'格':'','shield']];
    $('#archive-detail').innerHTML=`<div class="archive-description premium-panel"><h3>${escape(d.role)}</h3><div class="archive-stats">${stats.map(([label,value,unit,type])=>`<div>${type==='fons'?'<img src="assets/fons-ticket.png" alt="">':icon(type)}<small>${label}</small><strong>${escape(value)}<em>${unit}</em></strong></div>`).join('')}</div><p>${escape(d.description)}</p></div><h4>叠加效果</h4><div class="archive-upgrades">${(d.upgrades||['按基础形态出战']).map((text,index)=>`<div><b>${['一叠','二叠','三叠'][index]}</b><span>${escape(text)}</span></div>`).join('')}</div><p class="archive-health">${icon('heart')}生命值　${[1,2,3].map(rank=>`${['一叠','二叠','三叠'][rank-1]} ${Math.round(A.unitHealth(kind,rank,ui.getMeta()))}`).join('　/　')}</p>`;

  }
  function selectReaction(id){
    reactionId=id;const r=A.REACTIONS.find(r=>r.id===id)||A.REACTIONS[0];
    for(const b of document.querySelectorAll('[data-reaction-choice]'))b.setAttribute('aria-pressed',String(b.dataset.reactionChoice===r.id));
    const examples=r.attrs.map(attribute=>A.ORDER.find(kind=>A.UNITS[kind].attribute===attribute&&!A.UNITS[kind].oneShot));
    $('#reaction-detail').innerHTML=`<header><h3>${r.name}</h3><span>持续 ${A.REACTION_SECONDS||6} 秒</span></header><div class="reaction-formula"><div>${r.attrs.map(attr).join('<b aria-hidden="true">+</b>')}</div><p>${escape(r.description)}</p></div><h4>搭配示例</h4><div class="reaction-example">${examples.map(k=>`<button data-example-kind="${k}"><img src="${ui.portrait(k)}" alt=""><span><strong>${escape(A.UNITS[k].name)}</strong>${attr(A.UNITS[k].attribute)}</span></button>`).join('')}</div><p class="reaction-rule">同一路部署后具备触发条件</p><h4>战场状态</h4><div class="reaction-states"><article><strong>${r.name} · 就绪</strong><span>等待命中</span></article>${icon('chevron-right')}<article class="active"><strong>${r.name} · 已触发</strong><progress max="6" value="6" aria-label="反应效果持续时间示意"></progress><span>效果生效 · 6 秒</span></article></div><p class="reaction-note">队伍组合就绪，不代表效果已触发。</p>`;
    for(const button of $('#reaction-detail').querySelectorAll('[data-example-kind]'))button.onclick=()=>{$('[data-guide-tab="roster"]').click();selectGuide(button.dataset.exampleKind);};

  }
  function init(bridge){
    ui=bridge;document.body.classList.add('premium-ui');setupHome();setupBattle();setupCampaign();setupArchive();
    const deckTitle=document.createElement('h3');deckTitle.className='roster-title';deckTitle.innerHTML=icon('users')+'选择同事';$('.roster-section').prepend(deckTitle);
    $('.roster-section').append($('#deck-count'));
    const place=document.createElement('span');place.className='premium-place-label';place.innerHTML=icon('home')+'伊波恩门前'+ornament('slash-accent','place-stripes');$('.deck-header').append(place);
    const enemyTitle=$('.enemy-intel>h3');enemyTitle.innerHTML=icon('shield')+'敌方情报';
    const intelScroll=document.createElement('div');intelScroll.className='intel-scroll';intelScroll.tabIndex=0;intelScroll.setAttribute('aria-label','敌方情报列表');
    for(const child of [...$('.enemy-intel').children])if(child!==enemyTitle)intelScroll.append(child);
    $('.enemy-intel').append(intelScroll);
    $('#settings-title').insertAdjacentHTML('afterbegin',icon('settings'));
    const observer=new MutationObserver(records=>{
      for(const {target,attributeName} of records){
        if(attributeName!=='hidden'||target.hidden)continue;
        if(target.id==='result'){
          const next=$('#next-chapter');if(next)next.innerHTML=actionContents('下一关');
          if($('#retry-button').classList.contains('big-play'))$('#retry-button').innerHTML=actionContents($('#retry-button').textContent);
        }
      }
    });
    for(const node of document.querySelectorAll('.overlay,#supply-panel,#tactical-panel'))observer.observe(node,{attributes:true,attributeFilter:['hidden']});
    document.addEventListener('click',event=>{
      const button=event.target.closest(sceneButtons);if(!button||button.disabled||applyingScene)return;
      const label='准备出勤';
      if(transition(()=>button.click(),label)){event.preventDefault();event.stopImmediatePropagation();}
    },true);
    document.addEventListener('keydown',event=>{if(sceneTransition&&!applyingScene){if(['Escape','Enter',' '].includes(event.key))sceneTransition.finish();event.preventDefault();event.stopImmediatePropagation();}},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)sceneTransition?.finish();});
    motionPreference.addEventListener('change',()=>{if(reduceMotion())sceneTransition?.finish();});
    new MutationObserver(()=>{if(reduceMotion())sceneTransition?.finish();}).observe(document.body,{attributes:true,attributeFilter:['class']});
    document.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||b.disabled||document.body.classList.contains('reduce-motion'))return;
      clickFeedback(b,event);
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!$('#supply-panel').hidden){$('#supply-panel').hidden=true;$('#supply-button').setAttribute('aria-expanded','false');$('#supply-button').focus();}
    });
    $('#supply-button').setAttribute('aria-controls','supply-panel');
    root.EibonPremiumFrames.init();
  }
  function update(){
    if(!ui)return;
    const game=ui.getGame(),battle=!ui.isMenu();document.body.dataset.premiumScene=battle?'battle':'menu';
    $('#wave-label').textContent=game.phase==='ready'?'准备值班':game.phase==='preparing'?`第 ${game.wave+1} 波 · 战备`:game.endless?`第 ${game.wave} 波`:`第 ${game.wave} 波 / ${game.maxWaves}`;
    const boss=game.enemies.find(e=>A.ENEMIES[e.kind].boss&&e.hp>0);
    if(boss&&lastBoss!==boss.kind){lastBoss=boss.kind;$('#premium-boss-icon').src=ui.enemyPortrait(boss.kind);}
    $('#supply-button').setAttribute('aria-expanded',String(!$('#supply-panel').hidden));
    for(const card of $('#cards').children){const kind=card.dataset.kind,t=game.cooldowns[kind]||0;card.classList.toggle('cooling',t>0);card.setAttribute('aria-pressed',String(card.classList.contains('selected')));}
  }
  root.EibonPremiumUI={lanes,campaign,selectReaction,transition};
  root.EibonEvolutionUI={...previous,init(bridge){previous.init(bridge);init(bridge);},update(){previous.update();update();}};
})(window);
