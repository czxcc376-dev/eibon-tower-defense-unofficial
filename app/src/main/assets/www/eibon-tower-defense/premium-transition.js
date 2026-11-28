/* Opaque dispatch cards own the scene change: cover completely, commit, then uncover. */
(function(root){
  'use strict';
  const cast=['requiem','sakiri','mint'];
  const asset='assets/premium-ui-v1/';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const portrait=kind=>root.EibonCastPortraits?.path(kind)||`assets/cast-portraits-v4/${kind}.png`;
  const arrivalCast={requiem:{name:'安魂曲',role:'抛射',attribute:'dark'},sakiri:{name:'早雾',role:'吞噬',attribute:'curse'},mint:{name:'薄荷',role:'远程',attribute:'spirit'}};
  const imagesReady=Promise.all([asset+'title.png',asset+'page-background.png',...cast.map(portrait)].map(src=>{const image=new Image();image.src=src;return image.decode().catch(()=>{});}));
  const arrow='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 16h20M18 7l9 9-9 9" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
  function artwork(label){
    const title=label.replace(/^伊波恩\s*·\s*/,''),settled=/完成|整备|换班/.test(title);
    const line=title==='值班手册'?'每一位同事，都有自己的拿手好戏。':title==='补给站'?'准备妥当，再一起出发。':settled?'下一次出勤，也一起守住这里。':'与同事一起，守住伊波恩。';
    return `<div class="scene-composition"><div class="scene-backplate"><div class="scene-boxes"><i></i><i></i><i></i></div><svg viewBox="0 0 900 1000"><ellipse cx="400" cy="490" rx="320" ry="390"/><ellipse cx="400" cy="490" rx="340" ry="410"/></svg></div><img class="scene-brand" src="${asset}title.png" alt=""><div class="scene-copy"><h2>${escape(title)}</h2><span class="scene-title-rule"><i></i><i></i><i></i></span><p>${escape(line)}</p><div class="scene-ticket"><img src="assets/ui-icons/home.svg" alt=""><span>伊波恩门前</span>${arrow}</div></div><div class="scene-cast">${cast.map((kind,i)=>{const unit=root.EibonTD?.UNITS[kind]||arrivalCast[kind];return `<figure class="scene-colleague scene-colleague-${i}"><div class="scene-card-paper"><div class="scene-card-picture"><img src="${portrait(kind)}" alt=""></div><span class="scene-card-attribute"><img src="assets/attributes/${unit.attribute}.webp" alt=""></span><figcaption><strong>${escape(unit.name)}</strong><span>${escape(unit.role.split(' · ')[0])}</span></figcaption><svg class="scene-card-rim" viewBox="0 0 280 600" preserveAspectRatio="none"><path d="M25 2H278V575L255 598H2V25Z"/><path d="M29 10H270V571L251 590H10V29Z"/></svg><span class="scene-card-tab"></span></div></figure>`;}).join('')}</div><img class="scene-spark" src="${asset}gold-spark.png" alt=""><div class="scene-footer"><span>异环非官方同人游戏</span><span class="scene-skip">点击或按 Esc 跳过 ${arrow}</span></div></div>`;
  }
  function create({commit,onFinish,onReady,label='伊波恩 · 换班'}){
    const curtain=document.createElement('div');curtain.className='premium-scene-transition';curtain.setAttribute('aria-hidden','true');curtain.dataset.phase='covering';
    curtain.innerHTML=`<div class="scene-sheet">${artwork(label)}</div>`;
    document.querySelector('.app').append(curtain);document.documentElement.classList.add('eibon-scene-changing');
    const sheet=curtain.querySelector('.scene-sheet'),animations=[];
    let committed=false,closed=false,revealed=false;
    const apply=()=>{if(committed)return;committed=true;commit();};
    const revealReady=()=>{if(revealed)return;revealed=true;onReady?.();};
    const cleanup=()=>{if(closed)return;closed=true;for(const animation of animations)animation.cancel();root.removeEventListener('resize',finish);curtain.remove();document.documentElement.classList.remove('eibon-scene-changing');onFinish();};
    const finish=()=>{if(closed)return;try{apply();revealReady();}finally{cleanup();}};
    const animate=(element,frames,options)=>{const animation=element.animate(frames,{fill:'both',...options});animations.push(animation);return animation;};
    curtain.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();finish();});root.addEventListener('resize',finish);
    const full='polygon(0% 0%,116% 0%,100% 100%,0% 100%)';
    const cover=animate(sheet,[{clipPath:'polygon(0% 0%,0% 0%,-16% 100%,-16% 100%)'},{clipPath:full}],{duration:180,easing:'cubic-bezier(.4,0,.2,1)'});
    animate(curtain.querySelector('.scene-copy'),[{translate:'-28px 0'},{translate:'0 0'}],{duration:280,easing:'cubic-bezier(.16,1,.3,1)'});
    curtain.querySelectorAll('.scene-colleague').forEach((card,i)=>animate(card,[{translate:`${42+i*14}px ${18-i*5}px`},{translate:'0 0'}],{duration:340,delay:45+i*35,easing:'cubic-bezier(.16,1,.3,1)'}));
    (async()=>{
      try{
        // Completion of the actual covering animation, never a timer, authorizes the page change.
        await cover.finished;if(closed)return;curtain.dataset.phase='covered';
        await animate(sheet,[{opacity:1},{opacity:1}],{duration:1000}).finished;if(closed)return;
        apply();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(closed)return;
        curtain.dataset.phase='revealing';revealReady();
        await animate(sheet,[{clipPath:full},{clipPath:'polygon(116% 0%,116% 0%,100% 100%,100% 100%)'}],{duration:260,easing:'cubic-bezier(.4,0,.2,1)'}).finished;
        cleanup();
      }catch{if(!closed)finish();}
    })();
    return {finish};
  }
  root.EibonSceneTransition={create,imagesReady};
  const loading=document.querySelector('#eibon-loading');
  if(loading){loading.insertAdjacentHTML('afterbegin',`<div class="scene-sheet">${artwork('准备出勤')}</div>`);loading.querySelector('.scene-skip')?.remove();}
})(window);
