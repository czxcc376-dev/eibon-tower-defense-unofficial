(function(){
  'use strict';
  const A=window.EibonTD,seat=new Image();seat.src='assets/cool-antique-v1/float-seat.png';
  const cargoIcons={};
  for(const [id,name] of Object.entries({battery:'battery',connector:'cable',repairChip:'repair'})){
    const image=new Image();image.onload=()=>refresh(true);image.src='assets/encounter-depth-v1/cargo-'+name+'.png';cargoIcons[id]=image;
  }
  seat.onload=()=>refresh(true);
  let bridge,tray,lastGame,lastItem,lastKey='',lastSerial=-1,lastCount=0,lastRemaining=0,lastSelected,expanded=false;
  function icon(ctx,id,x,y,w,h){ctx.save();ctx.translate(x,y);
    if(id==='floatSeat'&&seat.complete&&seat.naturalWidth)ctx.drawImage(seat,-w/2,-h/2,w,h);
    else if(cargoIcons[id]?.complete&&cargoIcons[id].naturalWidth){const image=cargoIcons[id],scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);ctx.drawImage(image,-image.naturalWidth*scale/2,-image.naturalHeight*scale/2,image.naturalWidth*scale,image.naturalHeight*scale);}
    else{ctx.lineWidth=2;ctx.strokeStyle='#233340';ctx.fillStyle=A.FIELD_ITEMS[id]?.color||'#d2c6b1';ctx.beginPath();ctx.roundRect(-w*.32,-h*.4,w*.64,h*.8,3);ctx.fill();ctx.stroke();ctx.strokeStyle='#f9f2e5';ctx.beginPath();
      if(id==='battery'){ctx.moveTo(0,-h*.3);ctx.lineTo(-w*.12,0);ctx.lineTo(w*.1,0);ctx.lineTo(0,h*.29);}
      else if(id==='connector'){ctx.moveTo(-w*.18,-h*.2);ctx.lineTo(w*.18,h*.2);ctx.moveTo(w*.18,-h*.2);ctx.lineTo(-w*.18,h*.2);}
      else{ctx.moveTo(-w*.17,0);ctx.lineTo(w*.17,0);ctx.moveTo(0,-h*.24);ctx.lineTo(0,h*.24);}ctx.stroke();}ctx.restore();
  }
  function setExpanded(value){
    expanded=value;
    const toggle=tray.querySelector('.field-tray-label'),content=tray.querySelector('.field-tray-content'),stock=tray.querySelector('.field-tray-stock');
    if(!expanded&&content.contains(document.activeElement))toggle.focus({preventScroll:true});
    content.hidden=!expanded;
    tray.classList.toggle('is-collapsed',!expanded);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.setAttribute('aria-label',(expanded?'收起':'展开')+'场景物资'+(lastCount?'，'+lastCount+'件可用':lastRemaining?'，道具生效中':'，暂无可用道具'));
    stock.hidden=expanded||!lastCount;
    stock.textContent=String(lastCount);
  }
  function init(ui){
    bridge=ui;tray=document.createElement('div');tray.id='field-tray';tray.setAttribute('aria-label','场景道具');
    tray.innerHTML='<button type="button" class="field-tray-label" aria-controls="field-tray-content" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 9-4 9 4v11l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v11M7.5 5l9 4v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><strong>场景物资</strong><span class="field-tray-stock" aria-hidden="true" hidden></span><svg class="field-tray-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="field-tray-content" id="field-tray-content" hidden><div class="field-tray-items"></div><span class="field-tray-tip"></span></div><span class="field-tray-announcement" role="status" aria-live="polite"></span>';
    const collapse=()=>{setExpanded(false);if(bridge.getSelected?.()?.startsWith('field:'))bridge.select(null);};
    tray.querySelector('.field-tray-label').addEventListener('click',()=>{if(expanded)collapse();else setExpanded(true);});
    tray.addEventListener('keydown',event=>{if(event.key==='Escape'&&expanded){event.preventDefault();event.stopPropagation();collapse();tray.querySelector('.field-tray-label').focus({preventScroll:true});}});
    document.querySelector('.deployment').append(tray);refresh(true);
  }
  function refresh(force=false){if(!bridge||bridge.getDragging?.())return;const g=bridge.getGame(),selected=bridge.getSelected?.(),ids=g.availableFieldItems?.()||Object.keys(A.FIELD_ITEMS).filter(k=>A.FIELD_ITEMS[k].space===g.spaceRule),stocks=Object.fromEntries(ids.map(id=>[id,g.fieldItemCount?.(id)??g.fieldInventory?.[id]??0])),count=Object.values(stocks).reduce((sum,n)=>sum+n,0),itemKey=ids.join('|');
    const remaining=ids.includes('battery')?Math.max(0,Math.ceil((g.lampUntil||0)-g.time)):0;
    const contextChanged=g!==lastGame||itemKey!==lastItem,targeting=ids.some(id=>selected==='field:'+id);
    const key=[itemKey,...Object.values(stocks),selected,g.phase,remaining,g.fieldSerial].join(':');if(!force&&!contextChanged&&key===lastKey)return;lastKey=key;
    // Disclosure follows new loot, not the HUD's repeated refresh or effect countdown.
    if(contextChanged){expanded=count>0||remaining>0||targeting;lastSerial=-1;}
    else if(count>lastCount||(targeting&&selected!==lastSelected))expanded=true;
    else if(!count&&!remaining&&!targeting&&(lastCount>0||lastRemaining>0))expanded=false;
    lastGame=g;lastItem=itemKey;lastSelected=selected;lastRemaining=remaining;
    const gained=count>lastCount,holder=tray.querySelector('.field-tray-items'),restoreItemFocus=holder.contains(document.activeElement),focusedItem=document.activeElement?.dataset?.fieldItem;holder.replaceChildren();tray.classList.toggle('has-field-item',!!ids.length);
    tray.classList.toggle('is-empty',!ids.length);tray.classList.toggle('is-multiple',ids.length>1);tray.classList.toggle('is-targeting',selected?.startsWith('field:')||false);
    tray.querySelector('.field-tray-tip').textContent=targeting?(selected==='field:floatSeat'?'选择一格水面':'选择错误格'):remaining?remaining+'秒 · 生效中':ids.includes('connector')?'消音接线器：九格换位预警时点击':ids.length&&!count?'搬运箱必掉 · 战斗可补充':'';
    if(!ids.length){const empty=document.createElement('span');empty.className='field-empty';empty.textContent='本场暂无物资';holder.append(empty);lastCount=0;tray.querySelector('.field-tray-announcement').textContent='';setExpanded(expanded);if(restoreItemFocus)tray.querySelector('.field-tray-label').focus({preventScroll:true});return;}
    const buttons=[];
    for(const id of ids){const d=A.FIELD_ITEMS[id],stock=stocks[id],b=document.createElement('button');b.type='button';b.className='field-item';b.dataset.fieldItem=id;b.disabled=!stock||!['running','preparing'].includes(g.phase);b.setAttribute('aria-label',d.name+'，'+stock+'个。'+d.tip);b.setAttribute('aria-pressed',String(selected==='field:'+id));b.title=d.tip;
      const c=document.createElement('canvas');c.width=128;c.height=72;icon(c.getContext('2d'),id,64,36,118,48);b.append(c);const name=document.createElement('span');name.className='field-item-name';name.textContent=d.name;const num=document.createElement('b');num.className='field-item-count';num.innerHTML='<small>×</small>'+stock;b.append(name,num);
      b.addEventListener('pointerdown',e=>{if(['floatSeat','repairChip'].includes(id))bridge.beginFieldDrag(e,id,b);});b.addEventListener('click',e=>{if(['floatSeat','repairChip'].includes(id)){if(e.detail===0)bridge.select('field:'+id);return;}const result=g.useFieldItem(id);if(!result.ok)bridge.toast(result.error);else if(id==='connector')bridge.toast('消音成功 · 九格换位已取消');bridge.refresh();refresh(true);});holder.append(b);buttons.push(b);
      if(g.fieldSerial!==lastSerial&&gained&&stock>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([{transform:'translateY(4px)',filter:'brightness(1.22)'},{transform:'translateY(-2px)',filter:'brightness(1.04)',offset:.55},{transform:'translateY(0)',filter:'brightness(1)'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});
    }
    if(g.fieldSerial!==lastSerial){tray.querySelector('.field-tray-announcement').textContent=ids.filter(id=>stocks[id]>0).map(id=>A.FIELD_ITEMS[id].name+'，现有'+stocks[id]+'个').join('；');lastSerial=g.fieldSerial;}
    lastCount=count;setExpanded(expanded);
    if(restoreItemFocus){const match=buttons.find(b=>b.dataset.fieldItem===focusedItem&&!b.disabled),focus=expanded?match||buttons.find(b=>!b.disabled)||tray.querySelector('.field-tray-label'):tray.querySelector('.field-tray-label');focus.focus({preventScroll:true});}
  }
  function seatFootOffset(g,p,w,reduced){return (reduced?0:Math.sin(g.time*2+p.id)*1.6)-w*.025;}
  function drawSeat(ctx,g,p,x,y,w,reduced){const bob=reduced?0:Math.sin(g.time*2+p.id)*1.6;ctx.save();ctx.strokeStyle='#d8eeeb';ctx.lineWidth=1.7;ctx.globalAlpha=.75;ctx.beginPath();ctx.ellipse(x,y+5,w*.55,w*.12,0,.1,Math.PI*.95);ctx.stroke();ctx.restore();icon(ctx,'floatSeat',x,y+bob,w,w*.4);if(g.unitsAt(p.lane,p.col).some(u=>u.hp>0&&u.kind!=='haiyue')){ctx.save();ctx.fillStyle='#163d4255';ctx.beginPath();ctx.ellipse(x,y+seatFootOffset(g,p,w,reduced)+1,w*.16,w*.035,0,0,Math.PI*2);ctx.fill();ctx.restore();}}
  function drawCargo(ctx,g,e,x,y,h){if(!e.fieldItem)return;ctx.save();ctx.translate(x+h*.32,y-h*.65);ctx.rotate(-.45);icon(ctx,e.fieldItem,0,0,h*.72,h*.37);ctx.strokeStyle='#283746';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-h*.23,-h*.11);ctx.lineTo(h*.23,h*.11);ctx.moveTo(h*.23,-h*.11);ctx.lineTo(-h*.23,h*.11);ctx.stroke();ctx.restore();}
  function drawDrops(ctx,g,projection){for(const d of g.fieldDrops||[]){const t=Math.max(0,Math.min(1,(g.time-d.at)/1.3)),p=projection.point(d.x,d.lane+.6);ctx.save();ctx.globalAlpha=1-t;icon(ctx,d.kind,p.x,p.y-25-t*55,55,25);ctx.restore();}}
  window.EibonFieldUI={init,refresh,icon,drawSeat,seatFootOffset,drawCargo,drawDrops};
})();
