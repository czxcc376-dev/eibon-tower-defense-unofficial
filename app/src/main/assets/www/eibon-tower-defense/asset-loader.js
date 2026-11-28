/* Shared, bounded transport for game artwork. Successful assets stay with their owner. */
(function(root){
  'use strict';
  const queue=[];
  let active=0,sequence=0;
  const stats={attempts:0,retries:0,failures:0,completed:0,active:0,queued:0};
  function pump(){
    queue.sort((a,b)=>b.priority-a.priority||a.order-b.order);
    while(active<6&&queue.length){
      const job=queue.shift();active++;stats.active=active;stats.queued=queue.length;
      Promise.resolve().then(job.work).then(job.resolve,job.reject).finally(()=>{active--;stats.active=active;pump();});
    }
    stats.queued=queue.length;
  }
  function slot(work,priority){return new Promise((resolve,reject)=>{queue.push({work,priority,order:sequence++,resolve,reject});pump();});}
  function retryURL(url,attempt){
    const target=new URL(url,root.location?.href||'http://localhost/');
    if(attempt>0)target.searchParams.set('eibon_retry',String(attempt));
    return attempt>0?target.href:String(url);
  }
  async function retry(url,work,{attempts=3,timeoutMs=30000,priority=0}={}){
    let lastError;
    for(let attempt=0;attempt<attempts;attempt++){
      if(attempt){stats.retries++;await new Promise(resolve=>setTimeout(resolve,attempt*500));}
      try{
        const result=await slot(async()=>{
          stats.attempts++;
          const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
          try{return await work(retryURL(url,attempt),controller.signal);}finally{clearTimeout(timer);}
        },priority);
        stats.completed++;return result;
      }catch(error){lastError=error;}
    }
    stats.failures++;
    const error=new Error('素材加载失败：'+url,{cause:lastError});error.assetURL=String(url);throw error;
  }
  function image(url,options={}){
    return retry(url,(src,signal)=>new Promise((resolve,reject)=>{
      const img=new Image();img.decoding='async';
      if(options.crossOrigin!==false)img.crossOrigin='anonymous';
      let settled=false;
      const finish=(ok,error)=>{
        if(settled)return;settled=true;img.onload=img.onerror=null;signal.removeEventListener('abort',abort);
        if(ok)resolve(img);else{img.src='';reject(error||new Error('Image request failed'));}
      };
      const abort=()=>finish(false,new Error('Image request timed out'));
      img.onload=()=>finish(true);img.onerror=()=>finish(false);
      signal.addEventListener('abort',abort,{once:true});img.src=src;
    }),options);
  }
  function json(url,options={}){
    return retry(url,async(src,signal)=>{
      const response=await fetch(src,{signal});if(!response.ok)throw new Error('HTTP '+response.status);
      return response.json();
    },options);
  }
  function group(base,files,{label='游戏素材',onError=()=>{},...options}={}){
    const entries=new Map();
    function get(file,retryFailed=false){
      let item=entries.get(file);
      if(item&&(!retryFailed||item.ready||item.pending))return item;
      if(!item){item={image:null,ready:false,pending:false,promise:null};entries.set(file,item);}
      item.pending=true;
      item.promise=image(new URL(file,base).href,options).then(img=>{item.image=img;item.ready=true;return true;},error=>{item.error=error;onError(error);return false;}).finally(()=>{item.pending=false;});
      return item;
    }
    const names=[...new Set(files)];
    for(const file of names)get(file);
    return {get,get ready(){return Promise.all(names.map(file=>get(file).promise)).then(values=>values.every(Boolean));},
      async prepare(){
        const values=await Promise.all(names.map(file=>get(file,true).promise));
        if(!values.every(Boolean))throw new Error(label+'加载失败，请重试');
        return true;
      }};
  }
  async function all(tasks){
    const results=await Promise.allSettled(tasks),failure=results.find(result=>result.status==='rejected');
    if(failure)throw failure.reason;
    return results.map(result=>result.value);
  }
  root.EibonAssets={image,json,group,all,stats};
})(window);
