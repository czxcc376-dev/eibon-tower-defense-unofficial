/* Fixed-size vector contours. Each frame is drawn in its element's own pixels;
   corners and strokes never stretch, and every interior is opaque. */
(function(root){
  'use strict';
  const rules=[
    ['.toast,#terrain-alert,#field-tray,.field-item,#supply-panel button,.conveyor-heading','button'],
    ['#lesson-intel,.boss-banner','panel'],
    ['.cast-showcase','portrait'],
    ['#day-button','day'],['#endless-button','dark'],
    ['.unit-card,.conveyor-card','battle-card'],
    ['.deck-card,.deck-slot','card'],
    ['.deck-filters button','filter'],
    ['.premium-action,.big-play,#quick-start-button,#start-shift,#resume-button,.next-chapter','action'],
    ['.chapter-card,.tool-card,#supply-button,.store-product,.reaction-nav button','tile'],
    ['.premium-panel,.roster-section,.enemy-intel,.deck-bottom,.settings-panel,.pause-panel,.result-panel,.archive-description,#supply-panel,#tactical-panel','panel'],
    ['.back-button,.text-button,.close-button,.pause-emblem,.roster-title,.lineup-label,#deck-count,.enemy-intel>h3,.extra-modes button,.guide-tabs button,.chapter-pagination button,.deck-filters button,#recommended-deck,.pause-actions button,.site-desktop-return,.dashboard .status,.dashboard .icon-button,.dashboard .square-button,#premium-location,.shift-clock,.boss-meter,.premium-place-label,.chapter-card>small,#store-products button,.archive-roster-nav button,.reaction-example button,.bank-balance','button']
  ];
  const selector=rules.map(r=>r[0]).join(',');
  const uri=(w,h,art)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`)}")`;
  function paperMotif(w,h){
    const s=Math.min(170,w*.36,h*.4),x=w-s-25,y=h-s-25;
    let dots='';for(let row=0;row<7;row++)for(let col=0;col<7-row;col++)dots+=`<circle cx="${28+col*11}" cy="${h-34-row*11}" r="${1.8-row*.17}" fill="#c9bccd"/>`;
    return `<g opacity=".45">${dots}</g><g transform="translate(${x} ${y}) rotate(-12 ${s/2} ${s/2})" fill="none" stroke="#dad2df" stroke-width="1.5"><circle cx="${s/2}" cy="${s/2}" r="${s*.45}" stroke-dasharray="3 8"/><circle cx="${s/2}" cy="${s/2}" r="${s*.34}"/><path d="M${s*.19} ${s*.31}Q${s*.35} ${s*.25} ${s*.5} ${s*.35}Q${s*.65} ${s*.25} ${s*.81} ${s*.31}V${s*.67}Q${s*.66} ${s*.61} ${s*.5} ${s*.72}Q${s*.34} ${s*.61} ${s*.19} ${s*.67}ZM${s*.5} ${s*.35}V${s*.72}"/><path d="M${s*.26} ${s*.4}l${s*.16} ${s*.025}m${-s*.16} ${s*.07}l${s*.16} ${s*.025}m${s*.16} ${-s*.095}l${s*.16} ${-s*.025}m${-s*.16} ${s*.095}l${s*.16} ${-s*.025}"/></g>`;
  }
  function draw(w,h,type,showPaperMotif=true){
    const ink='#303238',paper='#fbf9f5',dark=type==='dark',battleCard=type==='battle-card',card=type==='card'||battleCard;
    if(type==='filter'){
      const r=w-2,b=h-2,c=9;
      return uri(w,h,`<path d="M${c+2} 2H${r-c}L${r} ${c+2}V${b-c}L${r-c} ${b}H${c+2}L2 ${b-c}V${c+2}Z" fill="${paper}" stroke="${ink}" stroke-width="1.5"/><path d="M${c+4} 6H${r-c-2}L${r-4} ${c+4}V${b-c-2}L${r-c-2} ${b-4}H${c+4}L6 ${b-c-2}V${c+4}Z" fill="none" stroke="#c9c1cc"/>`);
    }
    if(type==='action'){
      const k=Math.min(24,h*.2),slant=Math.min(26,h*.18),r=w-8,b=h-10;
      const outer=`M${slant+k} 6H${w*.6}L${w*.64} 2H${r-k}L${r} ${k+2}L${r-slant} ${b-k}L${r-slant-k} ${b}H${w*.38}L${w*.35} ${h-4}H${w*.25}L${w*.22} ${b}H${k+7}L7 ${b-k}Z`;
      const inner=`M${slant+k+3} 13H${w*.6+2}L${w*.64+2} 9H${r-k-3}L${r-8} ${k+5}L${r-slant-7} ${b-k-3}L${r-slant-k-3} ${b-7}H${w*.38-2}L${w*.35-2} ${h-11}H${w*.25+2}L${w*.22+2} ${b-7}H${k+10}L15 ${b-k-3}Z`;
      const ax=w*.79,ar=r-12,cx=(ax+ar-slant*.5)/2,cy=h*.49,ah=Math.min(34,h*.27);
      const cornerY=Math.min(h*.48,62),cornerX=(slant+k)+(7-slant-k)*(cornerY-6)/(b-k-6);
      const art=`<defs><clipPath id="a"><path d="${inner}"/></clipPath><clipPath id="outer"><path d="${outer}"/></clipPath></defs><path d="${outer}" transform="translate(2 3)" fill="#b1abb5" stroke="${ink}" stroke-width="2"/><path d="${outer}" fill="${paper}" stroke="${ink}" stroke-width="2"/><path d="${inner}" fill="none" stroke="#b0a7b4"/><g clip-path="url(#a)"><path d="M${w*.59} ${h-7}l${h*.7} ${-h}h27l${-h*.7} ${h}Z" fill="#ede5ef"/><path d="M${w*.63} ${h-7}l${h*.7} ${-h}" fill="none" stroke="#dcd0e0" stroke-width="2"/><path d="M${w*.68} ${h*.76}q10 -22 35 -9l6 -11 8 11q23 -14 43 5q-23 -2 -32 19q-13 -14 -25 1q-9 -15 -35 -6Z" fill="#ddd3e2" opacity=".75"/></g><path d="M${slant+k} 6H${slant+k+24}L${cornerX} ${cornerY}Z" clip-path="url(#outer)" fill="#ff717a" stroke="${ink}" stroke-width="1"/><path d="M${ax+slant*.5} 14H${ar-k+6}L${ar} ${k+8}L${ar-slant+3} ${b-k-1}L${ar-slant-k+8} ${b-6}H${ax-7}L${ax-13} ${b-k-3}Z" fill="#00c7b9" stroke="${ink}" stroke-width="2"/><path d="M${cx-ah*.32} ${cy-ah*.55}L${cx+ah*.48} ${cy}L${cx-ah*.32} ${cy+ah*.55}Z" fill="#fffdf8"/><path d="M${k+19} ${h-22}h10l7-7h-10zM${k+34} ${h-22}h10l7-7h-10zM${k+49} ${h-22}h10l7-7h-10z" fill="#99939f"/>`;
      return uri(w,h,art);
    }
    if(type==='portrait'){
      const contour=`M51 5H${w-30}L${w-6} 29V${h-45}L${w-46} ${h-6}H25L5 ${h-26}V51Z`;
      const art=`<path d="${contour}" transform="translate(3 4)" fill="#b5afb9" stroke="${ink}" stroke-width="2"/><path d="${contour}" fill="${paper}" stroke="${ink}" stroke-width="2"/><path d="M53 13H${w-34}L${w-14} 33V${h-49}L${w-50} ${h-14}H29L13 ${h-30}V55Z" fill="#eae4ef" stroke="#aaa2ad"/><path d="M7 53L53 7H91L7 91Z" fill="#ff727c" stroke="${ink}"/><path d="M${w-55} ${h-6}L${w-6} ${h-55}V${h-39}L${w-39} ${h-6}Z" fill="#00c8b9" stroke="${ink}"/><path d="M27 ${h-28}h9l8-8h-9zM41 ${h-28}h9l8-8h-9zM55 ${h-28}h9l8-8h-9z" fill="#747079"/>`;
      return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`)}")`;
    }
    if(type==='day'){
      // An asymmetric cut removes the upper-left wedge; it is not a beveled rectangle.
      const outline=`M108 6H${w-29}L${w-7} 32L${w-37} ${h-34}L${w-65} ${h-9}H34L8 ${h-38}L43 65Z`;
      const inner=`M111 13H${w-33}L${w-15} 35L${w-44} ${h-37}L${w-68} ${h-17}H38L16 ${h-41}L50 69Z`;
      const art=`<path d="${outline}" transform="translate(3 4)" fill="#aaa7aa" stroke="#303238" stroke-width="1.8"/><path d="M44 68L57 45L98 24L118 24L56 81Z" fill="#ff6b70" stroke="#303238" stroke-width="1.5"/><path d="${outline}" fill="${paper}" stroke="#303238" stroke-width="2"/><path d="${inner}" fill="none" stroke="#a8a3a5" stroke-width="1.1"/><path d="M${w-101} ${h-8}H${w-64}L${w-37} ${h-34}L${w-33} ${h-54}L${w-50} ${h-35}L${w-69} ${h-18}H${w-93}Z" fill="#ff757a" stroke="#565054" stroke-width="1"/><g fill="#8e8b91"><path d="M${w-103} ${h-31}h8l7-8h-8zM${w-91} ${h-31}h8l7-8h-8zM${w-79} ${h-31}h8l7-8h-8z"/></g>`;
      return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`)}")`;
    }
    const c=Math.min(type==='panel'?27:type==='button'?17:22,h*.23,w*.16),x=4,y=4,r=w-9,b=h-9;
    let points=`${x+c},${y} ${r-c},${y} ${r},${y+c} ${r},${b-c} ${r-c},${b} ${x+c},${b} ${x},${b-c} ${x},${y+c}`;
    if(card)points=battleCard?`${x+c},${y} ${r},${y} ${r},${b} ${x},${b} ${x},${y+c}`:`${x+c},${y} ${r},${y} ${r},${b-c} ${r-c},${b} ${x+c},${b} ${x},${b-c} ${x},${y+c}`;
    if(type==='panel'){const tab=Math.min(180,w*.37);points=`${x+c},${y+18} ${x+c+18},${y} ${tab},${y} ${tab+21},${y+18} ${r-c},${y+18} ${r},${y+18+c} ${r},${b-c} ${r-c},${b} ${x+c},${b} ${x},${b-c} ${x},${y+18+c}`;}
    if(type==='day'||dark){const slant=Math.min(33,w*.15);points=`${x+slant+c},${y} ${r-c},${y} ${r},${y+c} ${r-slant},${b-c} ${r-slant-c},${b} ${x+c},${b} ${x},${b-c} ${x+slant},${y+c}`;}
    const fill=dark?'#303137':paper;
    let content=`<defs><clipPath id="inside"><polygon points="${points}"/></clipPath></defs><polygon points="${points}" transform="translate(3 4)" fill="#a6a5a6" stroke="${ink}" stroke-width="1.7"/><polygon points="${points}" fill="${fill}" stroke="${ink}" stroke-width="2"/><g clip-path="url(#inside)">`;
    content+=`<path d="M 4 47 L 47 4 L 70 4 L 4 70 Z" fill="#ff6e73"/><path d="M ${w-65} ${h-4} L ${w-4} ${h-65} L ${w-4} ${h-38} L ${w-38} ${h-4} Z" fill="${dark?'#00cec1':'#ff6e73'}"/>`;
    content+=`<polygon points="${points}" transform="translate(${w*.025} ${h*.025}) scale(.95)" fill="${fill}" stroke="${dark?'#74777c':'#939294'}" stroke-width="1"/>`;
    if(card){content+=`<rect x="8" y="${h*.81}" width="${w-16}" height="${h*.19}" fill="#36383e"/><path d="M8 ${h*.65}H${w-8}" stroke="#c4c1c5"/>`;}
    if(type==='panel'||type==='tile'){for(let row=0;row<5;row++)for(let col=0;col<8-row;col++)content+=`<circle cx="${w-26-col*10}" cy="${34+row*10}" r="1.35" fill="#cbc8c9" opacity="${.6-row*.09}"/>`;if(showPaperMotif&&w>210&&h>180)content+=paperMotif(w,h);}
    if(dark){content+=`<path d="M ${w*.15} ${h*.88} Q ${w*.24} ${h*.70} ${w*.45} ${h*.76} L ${w*.48} ${h*.69} L ${w*.52} ${h*.77} Q ${w*.71} ${h*.68} ${w*.84} ${h*.82} Q ${w*.67} ${h*.77} ${w*.61} ${h*.92} Q ${w*.53} ${h*.80} ${w*.44} ${h*.94} Q ${w*.33} ${h*.80} ${w*.15} ${h*.88}Z" fill="#51525b"/>`;}
    content+='</g>';
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`)}")`;
  }
  function init(){
    const tracked=new WeakSet(),sizes=new WeakMap();
    function paint(el){const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!w||!h)return;const key=w+':'+h+':'+el.dataset.premiumFrame;if(sizes.get(el)===key)return;sizes.set(el,key);el.style.setProperty('--frame-svg',draw(w,h,el.dataset.premiumFrame,!el.classList.contains('pause-panel')));
      if(el.classList.contains('pause-panel')&&!el.querySelector('.pause-book-art')){const book=document.createElement('img');book.className='pause-book-art';book.src='assets/pause-art-v1/open-book.png';book.alt='';book.setAttribute('aria-hidden','true');el.prepend(book);}
      if(el.dataset.premiumFrame==='portrait'){
        let rim=el.querySelector(':scope>.premium-portrait-rim');if(!rim){rim=document.createElementNS('http://www.w3.org/2000/svg','svg');rim.classList.add('premium-portrait-rim');rim.setAttribute('aria-hidden','true');el.prepend(rim);}
        rim.setAttribute('viewBox',`0 0 ${w} ${h}`);
        rim.innerHTML=`<path d="M51 5H${w-30}L${w-6} 29V${h-45}L${w-46} ${h-6}H25L5 ${h-26}V51Z" fill="none" stroke="#303238" stroke-width="2"/><path d="M7 53L53 7H91L7 91Z" fill="#ff727c" stroke="#303238"/><path d="M${w-55} ${h-6}L${w-6} ${h-55}V${h-39}L${w-39} ${h-6}Z" fill="#00c8b9" stroke="#303238"/>`;
      }
      if(el.dataset.premiumFrame==='card'||el.dataset.premiumFrame==='battle-card'){
        const c=Math.min(22,h*.23,w*.16),r=w-9,b=h-9,tw=Math.min(w*.52,Math.max(34,w*.36)),th=Math.max(24,h*.17);
        const outer=el.dataset.premiumFrame==='battle-card'?`${4+c},4 ${r},4 ${r},${b} 4,${b} 4,${4+c}`:`${4+c},4 ${r},4 ${r},${b-c} ${r-c},${b} ${4+c},${b} 4,${b-c} 4,${4+c}`;
        let rim=el.querySelector(':scope>.premium-card-rim');if(!rim){rim=document.createElementNS('http://www.w3.org/2000/svg','svg');rim.classList.add('premium-card-rim');rim.setAttribute('aria-hidden','true');el.prepend(rim);}
        rim.setAttribute('viewBox',`0 0 ${w} ${h}`);rim.innerHTML=`<polygon points="${outer}" fill="none" stroke="#303238" stroke-width="2"/><path d="M${4+c} 4H${tw}L${tw-10} ${th}H4V${4+c}Z" fill="#fbf9f5" stroke="#303238" stroke-width="1.5"/>`;
        el.style.setProperty('--index-width',(tw-15)+'px');el.style.setProperty('--index-height',(th-6)+'px');
        if(el.dataset.premiumFrame==='battle-card'){
          let layer=el.querySelector(':scope>.premium-cooldown-layer');
          const cover=el.querySelector('.cooldown-cover'),text=el.querySelector('.cooldown-text');
          if(!layer&&cover&&text){layer=document.createElement('span');layer.className='premium-cooldown-layer';layer.append(cover,text);el.append(layer);}
          // One fixed contour clips both the moving fill and its label, including the cut corner.
          if(layer)layer.style.clipPath=`polygon(${6+c}px 6px,${r-2}px 6px,${r-2}px ${b-2}px,6px ${b-2}px,6px ${6+c}px)`;
        }
      }
    }
    const resize=new ResizeObserver(entries=>entries.forEach(e=>paint(e.target)));
    function scan(){for(const el of document.querySelectorAll(selector)){if(tracked.has(el))continue;const rule=rules.find(([s])=>el.matches(s));el.dataset.premiumFrame=rule[1];tracked.add(el);resize.observe(el);paint(el);}}
    scan();let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))return;queued=true;requestAnimationFrame(()=>{queued=false;scan();});}).observe(document.body,{subtree:true,childList:true});
  }
  root.EibonPremiumFrames={init};
})(window);
