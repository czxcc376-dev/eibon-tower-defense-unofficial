(() => {
  'use strict';
  const overlay=document.querySelector('#eibon-loading'),bar=document.querySelector('#eibon-loading-progress');
  const percent=document.querySelector('#eibon-loading-percent'),label=document.querySelector('#eibon-loading-label');
  const retry=document.querySelector('#eibon-loading-retry');
  let imageFraction=0,crewFraction=0,gameReady=false,videoReady=false,videoSettled=false;
  let failed=false,finished=false,fatal=false,inFlight=false,prepare=null,video=null,videoTimer;
  function render(){
    if(failed||finished)return;
    const value=gameReady&&videoSettled?100:Math.min(98,Math.floor(imageFraction*50+crewFraction*48));
    bar.value=value;percent.textContent=`${value}%`;
    label.textContent=gameReady?(videoReady?'准备完毕，正在进入游戏…':'使用静态背景，正在进入游戏…'):imageFraction<1?'正在准备游戏素材…':'正在准备角色与三叠皮肤…';
    if(!gameReady||!videoSettled)return;
    finished=true;
    window.removeEventListener('error',scriptError,true);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      document.body.removeAttribute('data-eibon-loading');overlay.classList.add('is-ready');
      setTimeout(()=>{overlay.hidden=true;},260);
    }));
  }
  function fail(message,unrecoverable=false){
    if(finished)return;
    failed=true;fatal=unrecoverable;label.textContent=message;
    retry.textContent=prepare&&!fatal?'重试缺失素材':'重新加载';retry.hidden=false;retry.disabled=false;
    retry.focus({preventScroll:true});
  }
  function scriptError(event){
    if(event.target instanceof HTMLScriptElement||event.error)fail('游戏程序未能加载完成，请重新加载。',true);
  }
  function settleVideo(ok){
    if(videoSettled)return;
    videoSettled=true;videoReady=ok;clearTimeout(videoTimer);
    if(video){
      video.removeEventListener('canplay',videoLoaded);video.removeEventListener('error',videoFailed);
      if(!ok){video.pause();video.hidden=true;video.removeAttribute('src');video.load();}
    }
    render();
  }
  const videoLoaded=()=>settleVideo(true),videoFailed=()=>settleVideo(false);
  function ready(){
    if(fatal)return;
    gameReady=true;failed=false;retry.hidden=true;
    // A decorative movie never holds an otherwise complete game behind the loader.
    if(!videoSettled)settleVideo(false);else render();
  }
  async function run(){
    if(inFlight||finished)return;
    inFlight=true;failed=false;fatal=false;retry.hidden=true;retry.disabled=true;render();
    try{await prepare();ready();}
    catch(error){
      if(!fatal)fail(navigator.onLine===false?'网络已断开。连接恢复后会自动重试，也可手动重试。':'部分游戏素材暂未载入，请重试缺失素材。');
      console.error(error);
    }finally{inFlight=false;retry.disabled=false;}
  }
  retry.addEventListener('click',()=>{if(prepare&&!fatal)run();else location.reload();});
  window.addEventListener('online',()=>{if(failed&&!fatal&&prepare)run();});
  window.addEventListener('error',scriptError,true);
  window.addEventListener('pagehide',event=>{if(!event.persisted){clearTimeout(videoTimer);video?.pause();}});
  window.EibonLoading={
    get videoReady(){return videoReady;},get videoFallback(){return videoSettled&&!videoReady;},
    images(loaded,total){imageFraction=total?Math.min(1,loaded/total):1;render();},
    crew(loaded,total){crewFraction=total?Math.min(1,loaded/total):1;render();},
    start(task){prepare=task;if(!fatal)return run();},ready,fail,
  };
  document.addEventListener('DOMContentLoaded',()=>{
    if(videoSettled)return;
    video=document.querySelector('#menu-video');
    if(!video||navigator.connection?.saveData){settleVideo(false);return;}
    video.addEventListener('canplay',videoLoaded);video.addEventListener('error',videoFailed);
    // Stream a playable buffer; downloading the entire movie is not a startup prerequisite.
    videoTimer=setTimeout(videoFailed,10000);video.src=video.dataset.src;video.load();
    if(video.readyState>=3)videoLoaded();
  },{once:true});
})();
