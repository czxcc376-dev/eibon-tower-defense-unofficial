/* Per-run encounter bags. Reading a forecast never advances any simulation RNG. */
(function(root){
  'use strict';
  const A=root.EibonTD,{Game:Previous}=A;
  if(A.ENDLESS_SHUFFLE_VERSION)return;
  const bosses=A.BOSS_ORDER.slice(),singleCount=bosses.length,duoCount=A.ENDLESS_DUO_ENCOUNTERS;
  const constructing=[];
  const mix=value=>{let x=value>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0;};
  const domains={1:0x4f1bbcdc,2:0x7a3e2195,3:0x52dce729};
  const combinations=size=>{
    const list=[];
    const visit=(start,selected)=>{if(selected.length===size){list.push(selected);return;}for(let i=start;i<=bosses.length-(size-selected.length);i++)visit(i+1,[...selected,bosses[i]]);};
    visit(0,[]);return list;
  };
  const templates={1:combinations(1),2:combinations(2),3:combinations(3)};
  const keyOf=group=>group.slice().sort().join('|');
  const shuffle=(list,random)=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
  function rawBag(seed,size,cycle){
    const random=A.makeRng(mix(seed^domains[size]^mix(cycle+1)));
    // Discard the LCG prefix so neighboring explicit seeds disperse immediately.
    for(let i=0;i<4;i++)random();
    const bag=shuffle(templates[size].map(group=>group.slice()),random);
    for(const group of bag)shuffle(group,random);
    return bag;
  }
  class Game extends Previous{
    constructor(options={}){
      if(!['endless','random'].includes(options.mode)){super(options);this.endlessShuffle=false;return;}
      const seed=Number.isInteger(options.seed)?options.seed>>>0:Math.floor(Math.random()*0x100000000)>>>0;
      // Flower-field construction asks stageBosses() before this constructor
      // regains control. A stack also keeps nested construction independent.
      constructing.push(seed);
      try{super({...options,seed});}finally{constructing.pop();}
      this.endlessShuffleSeed=seed;this.endlessShuffle=true;
    }
    endlessEncounterBag(size,cycle=0){
      this.endlessShuffleSeed??=constructing.at(-1)??0;
      this.endlessShuffleBags??=new Map();
      const key=size+':'+cycle;let bag=this.endlessShuffleBags.get(key);
      if(!bag){
        bag=rawBag(this.endlessShuffleSeed,size,cycle);
        // A fresh three-boss bag may repeat old combinations, but never the
        // encounter immediately preceding its boundary. No recursive lookup.
        if(size===3&&cycle>0){const last=rawBag(this.endlessShuffleSeed,size,cycle-1).at(-1);if(keyOf(last)===keyOf(bag[0]))[bag[0],bag[1]]=[bag[1],bag[0]];}
        this.endlessShuffleBags.set(key,bag);
      }
      return bag;
    }
    endlessEncounter(block){
      const numeric=Number(block),index=Number.isFinite(numeric)?Math.max(0,Math.floor(numeric)):0;
      if(index<singleCount)return this.endlessEncounterBag(1)[index].slice();
      if(index<singleCount+duoCount)return this.endlessEncounterBag(2)[index-singleCount].slice();
      const offset=index-singleCount-duoCount,length=templates[3].length,cycle=Math.floor(offset/length);
      return this.endlessEncounterBag(3,cycle)[offset%length].slice();
    }
    endlessBossAt(block){return this.endlessEncounter(block)[0];}
  }
  Object.assign(A,{Game,ENDLESS_SHUFFLE_VERSION:1,ENDLESS_SHUFFLE_RULES:{singleCount,duoCount,tripleBagSize:templates[3].length,perRunSeed:true,forecastConsumesRandom:false}});
})(typeof window!=='undefined'?window:globalThis);
