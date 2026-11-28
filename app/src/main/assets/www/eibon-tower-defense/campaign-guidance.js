/* Curriculum presentation. The campaign model owns progression, rewards and combat. */
(function(root){
 'use strict';
 const A=root.EibonTD,$=s=>document.querySelector(s),labels={recruit:'角色招募',elite:'精英练习',boss:'首领考核'};
 const text=(tag,value,className)=>{const node=document.createElement(tag);node.textContent=value;if(className)node.className=className;return node;};
 const names=kinds=>[...new Set(kinds||[])].filter(k=>A.UNITS[k]).map(k=>A.UNITS[k].name).join('、');
 function describe(stage,index=0,progress={}){
  if(!stage)return null;
  const data=stage.curriculum||{},rewards=A.rewardsFor(stage),type=data.type||((stage.boss||stage.bosses?.length)?'boss':rewards.length?'recruit':'elite'),cleared=index<(progress.cleared||0)||!!progress.completed?.includes(stage.id);
  const mentor=A.UNITS[data.mentor]?data.mentor:(stage.trial||[]).find(k=>A.UNITS[k])||(stage.lesson?.partners||[]).find(k=>A.UNITS[k]);
  return {type,label:labels[type]||'机制练习',objective:data.objective||stage.lesson?.title||stage.name,mentor,mentorName:mentor?A.UNITS[mentor].name:'',trial:names(stage.trial),rewards,recruitment:rewards.length?(cleared?'已招募：':'首通招募：')+names(rewards):'无新招募 · 运用已有同事',steps:(data.steps||[]).filter(s=>Number.isInteger(s.wave)&&s.wave>=1&&s.wave<=stage.waves),counters:(data.counters||[]).filter(c=>c.mechanic&&c.response),cleared};
 }
 function map(ui){
  const stages=A.CAMPAIGN,firstBoss=stages.findIndex(s=>describe(s).type==='boss'),bosses=stages.filter(s=>describe(s).type==='boss').length;
  if(firstBoss>=0&&stages.slice(firstBoss).every(s=>describe(s).type==='boss'))$('#campaign-progress').textContent=`前 ${firstBoss} 关招募与精英练习 · 后 ${bosses} 关首领考核 · 共 ${stages.length} 关`;
  for(const b of document.querySelectorAll('#chapter-list [data-chapter]')){
   const i=Number(b.dataset.chapter),stage=stages[i],view=describe(stage,i,ui.getProgress());if(!view)continue;
   b.dataset.curriculum=view.type;
   const wave=b.querySelector('.chapter-wave');if(wave)wave.replaceChildren(text('b',view.label),text('span',stage.waves+' 波'));
   b.title=`第 ${i+1} 关 · ${view.label}\n本关目标：${view.objective}\n${view.recruitment}`;
   b.setAttribute('aria-label',`第 ${i+1} 关，${stage.name}，${view.label}，${view.cleared?'已通关，可重玩':b.dataset.locked==='true'?'尚未开放，可查看课程':'可挑战'}。本关目标：${view.objective}。${view.recruitment}`);
  }
 }
 function chapter(stage,index,{progress={},button}={}){
  const panel=$('#premium-chapter-detail'),view=describe(stage,index,progress);if(!panel||!view)return;
  panel.dataset.curriculum=view.type;
  const outline=document.createElement('div');outline.className='curriculum-outline';outline.tabIndex=0;outline.setAttribute('aria-label','本关学习与招募');
  outline.append(text('small',view.label+' · 本关目标','curriculum-kicker'),text('strong',view.objective,'curriculum-objective'));
  const meta=document.createElement('div');meta.className='curriculum-meta';
  if(view.trial)meta.append(text('p','本关同行：'+view.trial));
  meta.append(text('p',view.recruitment));outline.append(meta);
  if(view.counters.length){const counter=view.counters[0];outline.append(text('p',counter.mechanic+' → '+counter.response,'curriculum-counter'));}
  else if(view.steps.length)outline.append(text('p','先练习：'+view.steps[0].title,'curriculum-counter'));
  const old=panel.querySelector(':scope>p');if(old)old.replaceWith(outline);else panel.querySelector('.chapter-preview-art')?.after(outline);
  const fact=panel.querySelector('.chapter-facts>span:last-child');if(fact)fact.textContent=view.cleared?'已完成，可再练习':view.rewards.length?'胜利后正式加入':'完成机制练习';
  if(button)panel.dataset.locked=String(button.dataset.locked==='true');
 }
 function deck(stage,{available=[],selected=[]}={}){
  let panel=$('#campaign-deck-learning');if(!stage){panel?.remove();return;}
  const i=A.CAMPAIGN.indexOf(stage),view=describe(stage,i,root.EibonUI?.getProgress?.()||{});
  if(!panel){panel=document.createElement('section');panel.id='campaign-deck-learning';panel.setAttribute('aria-label','本关学习目标');const parent=$('.intel-scroll')||$('.enemy-intel');parent?.prepend(panel);}
  panel.replaceChildren(text('small',view.label+' · 本关目标'),text('strong',view.objective),text('p',view.recruitment));
  if(view.trial)panel.append(text('p','本关可用：'+view.trial));
  for(const counter of view.counters){const row=document.createElement('p');row.className='curriculum-counter';row.append(text('b',counter.mechanic+'：'),document.createTextNode(counter.response));panel.append(row);}
  const subtitle=$('#deck-subtitle');if(subtitle){subtitle.textContent=`第 ${i+1} 关 · ${stage.name} · ${view.objective}`;subtitle.title=subtitle.textContent;}
 }
 function briefing(g,{guided=false,ui}={}){
  if(!g.chapter||guided)return;const view=describe(g.chapter,g.stageIndex,ui?.getProgress?.()||{});
  $('#coach-step').textContent=`第 ${g.stageIndex+1} 关 · ${view.label} / 战前准备`;
  const practice=view.counters[0],opening=view.steps.find(s=>s.wave===1);
  $('#coach-copy').textContent=view.objective+(practice?'\n\n'+practice.mechanic+'：'+practice.response:opening?.tip&&opening.tip!==view.objective?'\n\n'+opening.tip:'');
  const boss=g.chapter.boss&&A.ENEMIES[g.chapter.boss];
  $('#coach-objective').textContent=(boss?'通关目标：收容 '+boss.name:'通关目标：守住 '+g.maxWaves+' 波')+'\n'+view.recruitment;
  if(view.mentor&&ui){$('#coach-portrait').src=ui.portrait(view.mentor);$('#coach-portrait').alt=view.mentorName;$('#coach-portrait-name').textContent=view.mentorName+' · 本关重点';}
 }
 function wave(g){const view=describe(g.chapter,g.stageIndex);return view?.steps.find(s=>s.wave===g.wave)||null;}
 function result(g,progress,won){
  $('#campaign-next-learning')?.remove();const panel=$('.result-panel');panel?.classList.remove('has-curriculum-next');
  if(!won||!g.chapter||!panel)return;
  const candidate=g.stageIndex+1,fallback=candidate<A.CAMPAIGN.length&&(candidate<=(progress.cleared||0)||progress.completed?.includes(A.CAMPAIGN[candidate].id))?candidate:(progress.cleared||0)<A.CAMPAIGN.length?(progress.cleared||0):null;
  const nextIndex=g.nextCampaignStage===undefined?fallback:g.nextCampaignStage,next=Number.isInteger(nextIndex)?A.CAMPAIGN[nextIndex]:null;if(!next)return;
  const view=describe(next,nextIndex,progress),note=document.createElement('aside');note.id='campaign-next-learning';note.dataset.chapter=String(nextIndex);note.setAttribute('aria-label','下一关学习内容');
  note.append(text('strong',`下一关 · ${next.name}`),text('p',view.label+'：'+view.objective));panel.append(note);panel.classList.add('has-curriculum-next');
 }
 // Repair stale help text after the current model has installed its rules.
 for(const rules of Object.values(A.BOSS_COUNTER_GUIDANCE||{}))for(const rule of rules)if(rule.note)rule.note=rule.note.replaceAll('灵可需要升至二叠','灵可需要升至三叠');
 const whale=A.BOSS_COUNTER_GUIDANCE?.whale?.find(rule=>rule.label==='水底输出');if(whale){whale.label='水路部署与浮出集火';whale.note='潜水小兵须等浮出完成后集火，海月也不能命中完全潜入的小兵；海囚自身的水下机制保留。';}
 root.EibonCampaignGuidance={describe,map,chapter,deck,briefing,wave,result,version:1};
})(typeof window!=='undefined'?window:globalThis);
