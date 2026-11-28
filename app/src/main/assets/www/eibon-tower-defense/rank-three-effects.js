/* Skin-directed rank-three combat materials. Presentation only: never mutate game state. */
(function(root){
  'use strict';
  const profiles=Object.freeze({
    chiz:{name:'小吱',color:'#ec739e',accent:'#fff0c1',motif:'receipt-seal',meaning:'收据折角与盖章刻线'},
    mint:{name:'薄荷',color:'#32cfbf',accent:'#edfff5',motif:'wind-ribbons',meaning:'收束的三道旋风弧'},
    requiem:{name:'安魂曲',color:'#a363e4',accent:'#ffe7ff',motif:'gothic-cradle',meaning:'哥特尖拱与构造物晶滴'},
    sakiri:{name:'早雾',color:'#ff963c',accent:'#fff1b6',motif:'bite-notches',meaning:'鬼郎丸两侧短牙形刻痕'},
    daffodil:{name:'达芙蒂尔',color:'#4e92ff',accent:'#eef8ff',motif:'split-blades',meaning:'三次破甲斩的分裂刀痕'},
    nanally:{name:'娜娜莉',color:'#f16eaa',accent:'#fff0f5',motif:'triple-paw',meaning:'三发连射的三枚爪印曳迹'},
    adler:{name:'阿德勒',color:'#e4b75b',accent:'#fff6ce',motif:'shield-facets',meaning:'向前承压、向后护持的盾面折线'},
    xun:{name:'浔',color:'#d7ab56',accent:'#fff3c1',motif:'clock-fragments',meaning:'断续时钟刻度与停摆指针'},
    crimson:{name:'真红',color:'#ed417c',accent:'#fff1d0',motif:'dragon-claws',meaning:'龙爪三道火痕，红温时增强'},
    skia:{name:'翳',color:'#9b67d6',accent:'#e4c6ff',motif:'shadow-teeth',meaning:'贴地的不对称影刺'},
    haiyue:{name:'海月',color:'#60daeb',accent:'#eeffff',motif:'jelly-tide',meaning:'水母裙边外的潮纹与微珠'},
    iroi:{name:'伊洛伊',color:'#70cca3',accent:'#fff3d9',motif:'healing-sprigs',meaning:'治疗时舒展的两支新叶'},
    blackFeather:{name:'黑羽',color:'#bd435d',accent:'#fff2ed',motif:'opposed-feathers',meaning:'前后相向的标记羽锋'},
    lingko:{name:'灵可',color:'#61ded4',accent:'#fff1fa',motif:'linked-echoes',meaning:'相错的双重追击折面'},
    hania:{name:'哈尼娅',color:'#f979bf',accent:'#effff5',motif:'charge-combs',meaning:'两侧短促的分段充能齿'},
    edgar:{name:'埃德嘉',color:'#8bd7aa',accent:'#f9ffef',motif:'cleanse-aperture',meaning:'打开的净化框与清澈四芒'},
    jiuyuan:{name:'九原',color:'#b8a3f4',accent:'#fff5ff',motif:'revealing-lens',meaning:'侧向侦测透镜与聚焦线'},
    baicang:{name:'白藏',color:'#9aa0ed',accent:'#ffffff',motif:'severed-script',meaning:'斩断三条施法刻线'},
    hathor:{name:'哈索尔',color:'#66c8ce',accent:'#f1ffef',motif:'transfer-rails',meaning:'前后错位的搬运箭轨'},
    fadeya:{name:'法帝娅',color:'#9d68e6',accent:'#faf0ff',motif:'anchor-pins',meaning:'四个短锚钉界定稳定范围'},
    chaos:{name:'卡厄斯',color:'#ed646e',accent:'#fff2d9',motif:'broken-prism',meaning:'向外断开的能量盾碎棱'},
    zero:{name:'零',color:'#dfbd6b',accent:'#fffef4',motif:'four-cut',meaning:'四连斩对应四条短光刃'},
    elyms:{name:'曳尔沐',color:'#61e8d2',accent:'#f0fffa',motif:'relay-windows',meaning:'两个有交接方向的界面窗口'},
    exe:{name:'Exe',color:'#bd8cff',accent:'#fcf0ff',motif:'offset-frames',meaning:'错位像素帧与三段修复栅格'}
  });
  for(const p of Object.values(profiles))Object.freeze(p);
  const clamp=n=>Math.max(0,Math.min(1,n));
  function sample(game,u,reduced=false){
    const time=Number.isFinite(game.time)?game.time:0;
    const blocked=(u.sleepUntil||0)>time||(u.confusedUntil||0)>time||game.heldUnit===u;
    const skill=clamp(((u.skillPoseUntil||0)-time)/.65);
    let action=blocked?0:Math.max(clamp((u.anim||0)/.7),skill);
    if(!blocked&&u.kind==='zero')action=Math.max(action,clamp(1-(time-(u.zeroSlashAt??-99))/.46));
    if(!blocked&&u.kind==='elyms'&&game.screen?.active?.ownerId===u.id)action=Math.max(action,.45);
    const passive=u.kind==='adler'?(u.shield>0?1:.35):u.kind==='fadeya'?((u.sealedUntil||0)>time?.4:1):1;
    return {time,action,phase:reduced?0:time*.9+(u.id||0)*.61,breath:reduced?1:.88+.12*Math.sin(time*1.7+(u.id||0)),passive,hot:u.kind==='crimson'&&(u.hotUntil||0)>time,blocked};
  }
  function path(c,points,close=false,fill=false){c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);if(close)c.closePath();fill?c.fill():c.stroke();}
  function arc(c,x,y,r,a,b,sy=1){c.beginPath();c.ellipse(x,y,r,r*sy,0,a,b);c.stroke();}
  function diamond(c,x,y,w,h,fill=false){path(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],true,fill);}
  function star(c,x,y,s){path(c,[[x-s,y],[x+s,y]]);path(c,[[x,y-s],[x,y+s]]);}
  function bracket(c,x,y,w,h,flip=1){path(c,[[x+w*flip,y],[x,y],[x,y+h],[x+w*flip,y+h]]);}
  function feather(c,x,y,l,flip){path(c,[[x,y],[x+l*flip,y-l*.6],[x+l*.46*flip,y-l*.09]],true);for(let i=1;i<4;i++)path(c,[[x+l*.2*i*flip,y-l*.12*i],[x+l*(.2*i+.13)*flip,y-l*(.12*i+.2)]]);}
  function leaf(c,x,y,s,flip){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*flip,y-s*1.4,x+s*1.3*flip,y-s*.45);c.quadraticCurveTo(x+s*.8*flip,y+s*.1,x,y);c.fill();}
  function drawMotif(c,k,s,front){
    const a=s.action,phase=s.phase,move=Math.sin(phase)*.018;
    // All coordinates are normalized to the character's cell, not to its sprite sheet.
    switch(k){
      case 'chiz':
        if(!front){path(c,[[-.32,-.06],[-.27,-.23],[-.09,-.2],[-.14,-.03]],true);for(let i=0;i<3;i++)path(c,[[-.25+i*.045,-.15],[-.23+i*.045,-.09]]);}
        else if(a){diamond(c,.26,-.29-a*.05,.075,.045);path(c,[[.17,-.21],[.34,-.21]]);}break;
      case 'mint':
        for(let i=0;i<(front?2:3);i++){const y=-.1-i*.11;c.beginPath();c.moveTo(-.35,y+.04);c.bezierCurveTo(-.13,y-.12,.29,y+.04,.37+a*.1,y-.1);c.stroke();}break;
      case 'requiem':
        if(!front){path(c,[[-.28,-.05],[-.28,-.28],[-.14,-.44],[0,-.28],[0,-.07]]);path(c,[[.08,-.05],[.08,-.22],[.19,-.35],[.3,-.22],[.3,-.05]]);}
        else for(let i=0;i<3;i++)diamond(c,-.31+i*.3,-.12-(i%2)*.2-a*.05,.028,.056);break;
      case 'sakiri':
        for(const f of [-1,1]){arc(c,f*.2,-.14,.17,f<0?1.4:4.5,f<0?3.8:6.5,.6);if(front&&a)for(let i=0;i<2;i++)path(c,[[f*(.22+i*.07),-.24],[f*(.25+i*.07),-.12-a*.04],[f*(.28+i*.07),-.24]],true);}break;
      case 'daffodil':
        for(let i=0;i<3;i++)path(c,[[.08+i*.065,-.06],[.32+i*.03+(front?a*.12:0),-.38-i*.05]]);break;
      case 'nanally':
        for(let i=0;i<3;i++){const x=.18+i*.1+(front?a*.07:0),y=-.24-i*.06;diamond(c,x,y,.022,.026,front);if(front){c.beginPath();c.arc(x-.024,y-.038,.009,0,7);c.arc(x+.023,y-.038,.009,0,7);c.fill();}}break;
      case 'adler':
        if(!front){path(c,[[.24,-.52],[.42,-.42],[.4,-.15],[.24,-.04],[.13,-.15],[.13,-.42]],true);path(c,[[.24,-.51],[.24,-.06]]);}
        else if(a)path(c,[[-.32,-.12],[-.13,-.16],[.05,-.12],[.21,-.16]]);break;
      case 'xun':
        if(!front){for(let i=0;i<5;i++){const t=i*.72-.3;path(c,[[Math.cos(t)*.28,Math.sin(t)*.12-.13],[Math.cos(t)*.34,Math.sin(t)*.16-.13]]);}}
        else if(a){path(c,[[.25,-.15],[.25,-.36],[.38,-.36]]);diamond(c,.25,-.15,.025,.025,true);}break;
      case 'crimson':
        for(let i=0;i<3;i++){const x=.1+i*.09;c.beginPath();c.moveTo(x,-.06);c.quadraticCurveTo(x+.17,-.25,x+.06+(front?a*.06:0),-.37-i*.035);c.stroke();}if(s.hot&&front)diamond(c,-.27,-.15,.028,.07,true);break;
      case 'skia':
        for(let i=0;i<5;i++){const x=-.33+i*.15;path(c,[[x-.06,.015],[x+.01,-.04-(i%3)*.025-(front?a*.07:0)],[x+.065,.015]],true,front);}break;
      case 'haiyue':
        if(!front){for(let i=0;i<3;i++)arc(c,-.29+i*.29,-.1+move,.16,.1,Math.PI-.1,.34);}
        else for(const [x,y]of [[-.33,-.18],[.34,-.23],[.43,-.12]]){c.beginPath();c.arc(x,y-a*.045,.018,0,7);c.stroke();}break;
      case 'iroi':
        for(const f of [-1,1]){path(c,[[f*.2,-.03],[f*.26,-.24-(front?a*.07:0)]]);for(let i=0;i<2;i++)leaf(c,f*(.22+i*.02),-.07-i*.09,.055,f*(i?1:-1));}break;
      case 'blackFeather':
        feather(c,front?.18:-.12,front?-.16:-.07,.28,front?1:-1);break;
      case 'lingko':
        for(let i=0;i<2;i++){const x=(front?.19:-.35)+i*.12;path(c,[[x,-.08],[x+.12,-.26],[x+.06,-.4],[x-.06,-.21]],true);if(front&&a)path(c,[[x+.05,-.23],[x+.17+a*.05,-.23]]);}break;
      case 'hania':
        for(const f of [-1,1])for(let i=0;i<3;i++){const x=f*(.2+i*.055),y=-.1-i*.06;path(c,[[x,y],[x+f*.07,y-.04],[x+f*.03,y-.1]]);}break;
      case 'edgar':
        if(!front){bracket(c,-.27,-.31,.08,.24,1);bracket(c,.27,-.31,.08,.24,-1);}
        else if(a){star(c,-.31,-.4,.05);star(c,.33,-.2,.035);}break;
      case 'jiuyuan':
        if(!front){c.beginPath();c.ellipse(.29,-.2,.105,.06,-.3,0,7);c.stroke();diamond(c,.29,-.2,.018,.033,true);}
        else if(a){path(c,[[.34,-.28],[.46,-.37]]);path(c,[[.38,-.18],[.5,-.14]]);}break;
      case 'baicang':
        for(let i=0;i<3;i++){const y=-.13-i*.095;path(c,[[.05,y],[.19,y]]);path(c,[[.25+a*.04,y],[.39+a*.04,y]]);}if(front&&a)path(c,[[.14,-.05],[.31,-.45]]);break;
      case 'hathor':
        for(const f of [-1,1]){const x=f*.25;path(c,[[x+f*.08,-.2],[x,-.13],[x+f*.08,-.06]]);if(front&&a)path(c,[[x,-.13],[x-f*.1,-.13]]);}break;
      case 'fadeya':
        for(const [x,y,f]of [[-.3,-.04,1],[.3,-.04,-1],[-.23,-.3,1],[.23,-.3,-1]]){path(c,[[x+f*.07,y],[x,y],[x,y+.07]]);if(front&&a)diamond(c,x,y,.018,.035,true);}break;
      case 'chaos':
        for(let i=0;i<4;i++){const t=i*Math.PI/2+.35,r=.24+(front?a*.08:0),x=Math.cos(t)*r,y=Math.sin(t)*r*.55-.2;path(c,[[x-.04,y-.045],[x+.04,y-.045],[x+.055,y+.015],[x,y+.06]],false); }break;
      case 'zero':
        for(let i=0;i<4;i++){const f=i<2?-1:1,x=f*(.16+(i%2)*.12);if(!front||a){path(c,[[x,-.09],[x+f*(.12+a*.04),-.31-(i%2)*.07]]);if(front&&i===3)path(c,[[x+.02,-.09],[x+.17,-.38]]);}}break;
      case 'elyms':
        if(!front){bracket(c,-.32,-.36,.12,.23,1);bracket(c,.22,-.28,.12,.23,-1);path(c,[[-.17,-.28],[.08,-.28]]);}
        else if(a){path(c,[[.02,-.18],[.18,-.18],[.13,-.23]]);path(c,[[.18,-.18],[.13,-.13]]);}break;
      case 'exe':
        if(!front){bracket(c,-.3,-.32,.1,.2,1);bracket(c,.3,-.26,.1,.2,-1);}
        else for(let i=0;i<3;i++){const offset=(i%2?.035:0)+(a?.025:0);c.fillRect(.17+i*.055,-.4+offset,.034,.025);c.fillRect(-.31+i*.055,-.07-offset,.034,.025);}break;
    }
  }
  function draw(ctx,game,u,options={}){
    if(!ctx||!game||!u||u.rank!==3||u.hp<=0||game.heldUnit===u||!profiles[u.kind])return false;
    const {x,y,h,CW=90,CH=80,reducedMotion=false,layer='back'}=options;
    if(![x,y,h,CW,CH].every(Number.isFinite)||h<=0||CW<=0||CH<=0)return false;
    const front=layer==='front',p=profiles[u.kind],s=sample(game,u,reducedMotion);
    // Front accents only appear on real action frames, except low-contrast identity details.
    if(front&&s.action<=0&&!['haiyue','exe','skia'].includes(u.kind))return false;
    const width=Math.min(CW*1.14,h*1.06),height=Math.min(CH*1.15,h*.86);
    ctx.save();ctx.translate(x,y);ctx.scale(width,height);
    ctx.beginPath();ctx.rect(-.57,-.67,1.14,.8);ctx.clip();
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=(front?1.45:1.25)/Math.max(1,width);
    ctx.strokeStyle=front?p.accent:p.color;ctx.fillStyle=front?p.accent:p.color;
    ctx.globalAlpha=(front?.16+s.action*.62:.23+s.action*.25)*s.breath*s.passive*(s.blocked?.45:1);
    if(s.hot)ctx.globalAlpha=Math.min(.65,ctx.globalAlpha+.12);
    // A fine dark edge makes short cel accents readable on the pale street without glow.
    if(front&&s.action>0){const alpha=ctx.globalAlpha;ctx.strokeStyle='#344652';ctx.fillStyle=p.color;ctx.lineWidth=2.65/Math.max(1,width);ctx.globalAlpha=alpha*.63;drawMotif(ctx,u.kind,s,true);ctx.strokeStyle=p.accent;ctx.fillStyle=p.accent;ctx.lineWidth=1.15/Math.max(1,width);ctx.globalAlpha=alpha;}
    drawMotif(ctx,u.kind,s,front);ctx.restore();return true;
  }
  // Battle objects carry the source rank at creation. The WeakMap fallback samples once,
  // so upgrading or removing a shooter cannot change a projectile already in flight.
  const origins=new WeakMap();
  function origin(game,object){
    if(!object||typeof object!=='object')return null;
    if(origins.has(object))return origins.get(object);
    const u=object.sourceId==null?null:game.units?.find(v=>v.id===object.sourceId);
    const kind=object.sourceKind||u?.kind,rank=object.sourceRank??object.rank??u?.rank;
    const result=rank===3&&profiles[kind]?{kind,profile:profiles[kind]}:null;
    origins.set(object,result);return result;
  }
  const attackStyles=Object.freeze({chiz:'seal',mint:'wind',requiem:'gothic',sakiri:'bite',daffodil:'blade',nanally:'paw',adler:'shield',xun:'clock',crimson:'claw',skia:'shadow',haiyue:'tide',iroi:'leaf',blackFeather:'feather',lingko:'echo',hania:'charge',edgar:'cleanse',jiuyuan:'lens',baicang:'script',hathor:'transfer',fadeya:'anchor',chaos:'prism',zero:'fourcut',elyms:'relay',exe:'pixel'});
  function ellipse(c,x,y,rx,ry,rotation=0,fill=false){c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);fill?c.fill():c.stroke();}
  // Skin-directed palette: sampled from the outfits actually mounted by v2-atlas.
  const skinMaterials={
    chiz:['#ec739e','#fff0c1','#67384b','#d8ad56','花叶收银装'],
    mint:['#32cfbf','#edfff5','#17556d','#ffc969','魔女帽与星饰'],
    requiem:['#a363e4','#ffe7ff','#39204f','#f1bd69','紫玫瑰哥特装'],
    sakiri:['#ff963c','#fff1b6','#763549','#a88dec','南瓜与鬼郎丸'],
    daffodil:['#4e92ff','#eef8ff','#172f67','#99bcff','蓝黑剑装'],
    nanally:['#f16eaa','#fff0f5','#762851','#ffd7ed','绵绵飞虎'],
    adler:['#e4b75b','#fff6ce','#65502b','#ffe099','护盾与制服'],
    xun:['#d7ab56','#fff3c1','#65432c','#f3d38b','黄铜钟盘'],
    crimson:['#ed417c','#fff1d0','#5b1c4e','#ffb154','黑红龙角'],
    skia:['#9b67d6','#e4c6ff','#2b1e44','#bf9aff','影刺'],
    haiyue:['#60daeb','#eeffff','#256392','#d8a4ff','水母珠光'],
    iroi:['#70cca3','#fff3d9','#315e54','#ed9ac4','羊角与春叶'],
    blackFeather:['#bd435d','#fff2ed','#2a233b','#ded9ed','黑羽红花'],
    lingko:['#61ded4','#fff1fa','#356380','#fc86be','待机状态'],
    hania:['#f979bf','#effff5','#62366f','#5df0ce','糖色耳机'],
    edgar:['#8bd7aa','#f9ffef','#395f53','#d4f09f','净化叶纹'],
    jiuyuan:['#b8a3f4','#fff5ff','#51446c','#e7d9a9','白帽紫饰'],
    baicang:['#9aa0ed','#ffffff','#494568','#d6c9ff','白衣断咒'],
    hathor:['#66c8ce','#f1ffef','#355d64','#e8ce88','搬运轨迹'],
    fadeya:['#9d68e6','#faf0ff','#38274f','#f4ca68','紫金锚定'],
    chaos:['#ed646e','#fff2d9','#342d43','#65d6ef','新航线'],
    zero:['#dfbd6b','#fffef4','#615667','#c8d7fa','授勋日'],
    elyms:['#61e8d2','#f0fffa','#234e59','#a8b7ff','屏幕接力'],
    exe:['#bd8cff','#fcf0ff','#412b65','#75f1ee','像素修复']
  };
  function material(kind){const a=skinMaterials[kind];return {color:a[0],accent:a[1],deep:a[2],trim:a[3]};}
  function gradient(c,p,x1=-36,y1=24,x2=28,y2=-24){
    const g=c.createLinearGradient?.(x1,y1,x2,y2);if(!g?.addColorStop)return p.color;
    g.addColorStop(0,p.deep);g.addColorStop(.38,p.color);g.addColorStop(.72,p.accent);g.addColorStop(1,p.color);return g;
  }
  function ink(c,p,width=1.5){c.strokeStyle=p.deep;c.fillStyle=gradient(c,p);c.lineWidth=width;c.lineCap='round';c.lineJoin='round';}
  function glint(c,x,y,size,p,rotation=0){c.save();c.translate(x,y);c.rotate(rotation);c.fillStyle=p.accent;path(c,[[0,-size],[size*.19,-size*.18],[size*.65,0],[size*.19,size*.18],[0,size],[-size*.19,size*.18],[-size*.65,0],[-size*.19,-size*.18]],true,true);c.restore();}
  function light(c,p,rx,ry,alpha=.28){
    const g=c.createRadialGradient?.(0,0,1,0,0,rx);if(!g?.addColorStop)return;
    g.addColorStop(0,p.accent+'ac');g.addColorStop(.24,p.color+'65');g.addColorStop(1,p.color+'00');
    c.save();c.globalAlpha*=alpha;c.scale(1,ry/rx);c.fillStyle=g;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore();
  }
  function slash(c,x,y,length,width,rotation,p){
    c.save();c.translate(x,y);c.rotate(rotation);ink(c,p,1.15);
    c.beginPath();c.moveTo(-length*.57,width*.6);c.bezierCurveTo(-length*.2,-width*.9,length*.16,-width*1.1,length*.58,-width*.18);c.bezierCurveTo(length*.2,-width*.38,-length*.02,width*.24,-length*.57,width*.6);c.closePath();c.fill();c.stroke();
    c.strokeStyle=p.accent;c.lineWidth=1.4;c.beginPath();c.moveTo(-length*.29,width*.14);c.quadraticCurveTo(length*.07,-width*.7,length*.47,-width*.22);c.stroke();c.restore();
  }
  function ribbon(c,p,rx,ry,rotation,start,span,width=5){
    c.save();c.rotate(rotation);ink(c,p,1);
    c.beginPath();c.ellipse(0,0,rx,ry,0,start,start+span);c.ellipse(0,0,Math.max(1,rx-width),Math.max(1,ry-width*.55),0,start+span,start,true);c.closePath();c.fill();
    c.strokeStyle=p.accent;c.lineWidth=1.2;c.beginPath();c.ellipse(0,0,rx-1,ry-1,0,start+.1,start+span*.75);c.stroke();c.restore();
  }
  function shard(c,x,y,s,angle,p){c.save();c.translate(x,y);c.rotate(angle);ink(c,p,.8);path(c,[[0,-s],[s*.35,0],[0,s*.6],[-s*.27,0]],true,true);c.stroke();c.strokeStyle=p.accent;path(c,[[0,-s*.8],[0,s*.3]]);c.restore();}
  function paw(c,x,y,size,p){
    c.save();c.translate(x,y);ink(c,p,1.8);
    c.beginPath();c.moveTo(-size*.32,size*.2);c.bezierCurveTo(-size*.45,-size*.06,-size*.12,-size*.3,0,-size*.1);c.bezierCurveTo(size*.16,-size*.32,size*.47,-size*.02,size*.3,size*.24);c.quadraticCurveTo(0,size*.46,-size*.32,size*.2);c.fill();c.stroke();
    for(let i=0;i<3;i++){ellipse(c,(i-1)*size*.29,-size*(i===1?.36:.24),size*.12,size*.15,(i-1)*.4,true);ellipse(c,(i-1)*size*.29,-size*(i===1?.36:.24),size*.12,size*.15,(i-1)*.4);}
    c.strokeStyle=p.accent;c.lineWidth=2;arc(c,0,size*.06,size*.19,.25,2.6,.8);c.restore();
  }
  function plume(c,x,y,s,angle,p){
    p={...p,accent:p.color,color:p.deep,deep:'#181622'};
    c.save();c.translate(x,y);c.rotate(angle);ink(c,p,1);c.beginPath();c.moveTo(0,s*.6);c.bezierCurveTo(-s*.6,0,-s*.35,-s*.8,0,-s);c.bezierCurveTo(s*.48,-s*.35,s*.45,s*.05,0,s*.6);c.fill();c.stroke();c.strokeStyle=p.trim;c.lineWidth=1.2;path(c,[[0,-s*.8],[0,s*.65]]);for(let i=0;i<3;i++)path(c,[[0,-s*.45+i*s*.22],[s*.25,-s*.63+i*s*.24]]);c.restore();
  }
  function rose(c,x,y,s,p){c.save();c.translate(x,y);ink(c,p,1);for(let i=0;i<5;i++){c.save();c.rotate(i*1.256);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-s,-s,s,-s,s*.45,0);c.closePath();c.fill();c.stroke();c.restore();}c.fillStyle=p.accent;diamond(c,0,0,s*.18,s*.25,true);c.restore();}
  function circuit(c,p,q,pixel=false){
    ink(c,p,1.4);for(let i=0;i<2;i++){const x=-26+i*15,y=-22+i*12;c.fillStyle=gradient(c,p);c.globalAlpha*=.86;path(c,[[x,y],[x+32,y],[x+39,y+7],[x+39,y+28],[x,y+28]],true,true);c.stroke();c.strokeStyle=p.accent;path(c,[[x+4,y+6],[x+27,y+6]]);for(let j=0;j<3;j++){c.fillStyle=j===1?p.trim:p.accent;c.fillRect(x+5+j*9,y+13+(pixel?j%2*4:0),5,3);}}
    c.fillStyle=p.accent;path(c,[[7,-5],[23,4],[7,13],[11,4]],true,true);
  }
  function flight(c,kind,unused,t,reduced){
    const p=material(kind),phase=reduced?0:t*5,style=attackStyles[kind];light(c,p,52,24,.42);
    c.save();c.globalAlpha*=.34;slash(c,-24,2,74,11,0,p);c.restore();
    if(style==='wind'){
      for(let i=0;i<3;i++){c.save();c.translate(-i*10,(i-1)*7);ribbon(c,p,26,18,.1+i*.2,-1.7+Math.sin(phase)*.1,4.4,7);c.restore();}glint(c,-28,-18,6,{...p,accent:p.trim},.3);glint(c,8,-23,4,p);
    }else if(style==='paw'){
      c.save();c.globalAlpha*=.35;paw(c,-22,2,24,p);c.restore();paw(c,8,0,31,p);for(let i=0;i<2;i++)slash(c,-26,-9+i*19,29,5,-.12,p);
    }else if(style==='gothic'){
      rose(c,5,0,15,p);for(let i=0;i<3;i++)shard(c,-17-i*12,(i%2?1:-1)*10,6+i*.8,.6,p);ribbon(c,p,24,20,-.4,-1.4,2.4,3);glint(c,10,-17,4,{...p,accent:p.trim});
    }else if(style==='feather'){
      for(let i=0;i<3;i++)plume(c,4-i*14,(i-1)*9,16-i*2,1.4,p);glint(c,21,0,5,p);
    }else if(style==='tide'){
      for(let i=0;i<3;i++){c.save();c.translate(-i*13,0);ribbon(c,p,21,22,.08,-1.3,2.7,6);c.restore();}for(let i=0;i<3;i++){ink(c,p,1);ellipse(c,-27-i*9,(i-1)*10,3.5,4.5,0,true);glint(c,-27-i*9-1,(i-1)*10-1,2,p);}
    }else if(style==='leaf'){
      for(let i=0;i<3;i++){c.save();c.translate(-20+i*14,(i%2?1:-1)*7);ink(c,p,1);leaf(c,0,0,12,1);c.strokeStyle=p.accent;path(c,[[0,0],[12,-6]]);c.restore();}
    }else if(['pixel','relay'].includes(style)){circuit(c,p,0,style==='pixel');for(let i=0;i<3;i++){c.fillStyle=i%2?p.trim:p.accent;c.fillRect(-41-i*7,(i-1)*8,4,3);}}
    else if(style==='prism'){shard(c,7,0,25,Math.PI/2,p);for(let i=0;i<2;i++)shard(c,-20-i*10,(i*2-1)*10,9,1.3,{...p,color:p.trim});}
    else if(style==='seal'){ink(c,p,1);path(c,[[-17,-17],[12,-17],[20,-9],[20,14],[-17,14]],true,true);rose(c,3,0,9,p);}
    else if(style==='clock'){ribbon(c,p,19,19,0,-1.5,5.2,4);c.strokeStyle=p.accent;path(c,[[0,-12],[0,0],[10,4]]);}
    else if(style==='lens'){ribbon(c,p,22,13,-.4,0,5.7,4);shard(c,8,0,15,Math.PI/2,p);}
    else {for(let i=0;i<3;i++)slash(c,5-i*12,(i-1)*7,46,9,style==='claw'?-.32:-.1,p);}
    if(!reduced)glint(c,-43,Math.sin(phase)*9,3.3,p,.2);
  }
  function burst(c,kind,unused,q,reduced=false){
    const p=material(kind),style=attackStyles[kind],progress=reduced?.38:q;
    const attack=Math.min(1,progress/.18),release=Math.max(0,(progress-.18)/.82),size=.62+.5*(1-Math.pow(1-attack,3))-.16*release;
    c.save();c.scale(size,size);light(c,p,61,48,.62*(1-release));ink(c,p,1.3);
    // Distinct material silhouette; only short-lived local debris is shared.
    if(['blade','claw','script','fourcut','echo'].includes(style)){
      const n=style==='fourcut'?4:3;
      c.save();c.rotate((style==='claw'?-.25:.12)*(1-release));
      for(let i=0;i<n;i++){const rot=style==='claw'?-.85:style==='echo'?(i%2?-.6:.6):-.95+(i%2)*1.7;slash(c,(i-(n-1)/2)*10,(i%2?1:-1)*5,69-i*5,14-i,rot,p);}c.restore();
      if(style==='fourcut'){glint(c,0,0,17,{...p,accent:p.trim},.3);ribbon(c,p,37,25,.1,0,Math.PI*1.65,3);}
      if(style==='script'){c.strokeStyle=p.accent;for(let i=0;i<3;i++){path(c,[[-32,-16+i*16],[-16,-16+i*16]]);path(c,[[13,-16+i*16],[31,-16+i*16]]);}}
      if(style==='echo'){c.strokeStyle=p.trim;path(c,[[-31,18],[-23,18],[-23,26],[0,26]]);}
    }else if(style==='paw'){
      for(let i=0;i<3;i++)slash(c,-10+i*13,-9+i*3,62,9,-1.04,p);paw(c,8,8,43,p);glint(c,-31,-24,6,p);
    }else if(style==='gothic'){
      for(const f of [-1,1]){ink(c,p,1);path(c,[[f*18,28],[f*18,-15],[f*30,-34],[f*41,-15],[f*41,23]],true,true);c.strokeStyle=p.accent;path(c,[[f*24,20],[f*24,-11],[f*30,-24],[f*35,-11]]);}rose(c,0,0,25,p);ribbon(c,{...p,color:p.trim},31,34,-.2,-1.6,1.8,3);
    }else if(style==='bite'){
      const opening=8+15*(1-attack)+10*release;for(const f of [-1,1]){c.save();c.translate(0,f*opening);ribbon(c,p,38,22,0,f>0?0:Math.PI,Math.PI,8);for(let i=0;i<5;i++){c.fillStyle=gradient(c,p);const x=-30+i*13;path(c,[[x,f*9],[x+6,-f*(8-Math.abs(i-2)*2)],[x+12,f*9]],true,true);c.stroke();}c.restore();}glint(c,0,0,10,p);
    }else if(style==='shield'||style==='anchor'){
      c.fillStyle=gradient(c,p);path(c,[[0,-40],[30,-26],[27,14],[0,37],[-27,14],[-30,-26]],true,true);c.stroke();c.strokeStyle=p.accent;c.lineWidth=1.8;path(c,[[0,-32],[22,-21],[20,11],[0,28],[-20,11],[-22,-21]],true);path(c,[[0,-30],[0,26]]);path(c,[[-20,-19],[0,-8],[20,-19]]);glint(c,0,-8,9,{...p,accent:p.trim});
      for(const f of [-1,1]){c.strokeStyle=p.trim;c.lineWidth=2;bracket(c,f*39,-18,7,39,-f);}
    }else if(style==='leaf'||style==='cleanse'){
      ribbon(c,p,35,15,-.15,0,Math.PI*1.8,4);for(const f of [-1,1]){c.strokeStyle=p.deep;path(c,[[0,27],[f*18,1],[f*22,-25]]);for(let i=0;i<3;i++){c.fillStyle=gradient(c,p);leaf(c,f*(8+i*6),16-i*14,13,f);}}
      glint(c,0,-18,15,p);if(style==='leaf')rose(c,0,8,10,{...p,color:p.trim});else{c.strokeStyle=p.accent;bracket(c,-35,-31,9,48);bracket(c,35,-31,9,48,-1);}
    }else if(style==='clock'){
      ribbon(c,p,36,36,-.1,0,Math.PI*1.88,5);for(let i=0;i<12;i++){const a=i*Math.PI/6;c.strokeStyle=i%3?p.trim:p.accent;c.lineWidth=i%3?1:2;path(c,[[Math.cos(a)*27,Math.sin(a)*27],[Math.cos(a)*32,Math.sin(a)*32]]);}c.strokeStyle=p.accent;c.lineWidth=3;path(c,[[0,-21],[0,0],[17,8]]);glint(c,0,0,5,p);
    }else if(style==='feather'){
      for(let i=0;i<3;i++)plume(c,(i-1)*15,4+Math.abs(i-1)*9,29,(i-1)*.6,p);rose(c,0,9,11,{...p,color:'#e85470'});
    }else if(style==='shadow'){
      ribbon(c,p,41,12,-.1,0,6,4);for(let i=0;i<5;i++){const x=(i-2)*14;c.fillStyle=gradient(c,p);path(c,[[x-9,18],[x+4,-33+(i%2)*16],[x+9,18]],true,true);c.stroke();c.strokeStyle=p.accent;path(c,[[x+4,-25+(i%2)*16],[x+2,10]]);}
    }else if(style==='wind'||style==='tide'){
      for(let i=0;i<3;i++){c.save();c.rotate((i-1)*.34+(reduced?0:release*.45));ribbon(c,p,30+i*5,23+i*5,-.2,-1.8+i*.6,3.9,7-i);c.restore();}
      if(style==='wind'){glint(c,5,-28,8,{...p,accent:p.trim},.25);glint(c,-27,20,5,{...p,accent:p.trim});}else for(let i=0;i<4;i++){const a=i*1.7;ink(c,p,1);ellipse(c,Math.cos(a)*38,Math.sin(a)*31,4,6,a,true);glint(c,Math.cos(a)*38-1,Math.sin(a)*31-2,2,p);}
    }else if(style==='lens'){
      ribbon(c,p,35,25,-.3,0,6.1,5);ribbon(c,p,26,17,-.3,0,6.1,2);shard(c,0,0,20,0,p);for(const f of [-1,1]){c.strokeStyle=p.trim;path(c,[[f*31,-26],[f*40,-34]]);path(c,[[f*32,24],[f*42,30]]);}
    }else if(style==='seal'){
      c.fillStyle=gradient(c,p);path(c,[[-25,-31],[16,-31],[28,-19],[28,28],[-25,28]],true,true);c.stroke();c.strokeStyle=p.accent;for(let i=0;i<3;i++)path(c,[[-16,-16+i*9],[11,-16+i*9]]);rose(c,15,18,15,p);for(const f of [-1,1]){c.fillStyle=p.trim;leaf(c,f*25,13,12,f);}
    }else if(style==='charge'){
      for(const f of [-1,1]){c.save();c.translate(f*26,0);ribbon(c,p,13,28,f*.18,-1.6,3.2,7);c.restore();}for(let i=0;i<5;i++){c.fillStyle=i%2?p.trim:p.accent;c.fillRect(-17+i*7,-12-Math.sin(i*1.3+progress)*7,3,22+Math.sin(i)*7);}glint(c,0,-28,7,p);
    }else if(['pixel','relay','transfer'].includes(style)){
      if(style==='transfer'){for(const f of [-1,1]){c.save();c.translate(f*22,0);ribbon(c,p,15,31,-.2,-1.4,5.2,5);c.restore();}c.fillStyle=p.accent;path(c,[[-18,-4],[7,-4],[7,-14],[25,0],[7,14],[7,4],[-18,4]],true,true);}
      else{c.save();c.scale(1.25,1.25);circuit(c,p,progress,style==='pixel');c.restore();}
    }else if(style==='prism'){
      for(let i=0;i<5;i++){const a=i*1.256-.6;shard(c,Math.cos(a)*(22+release*7),Math.sin(a)*(22+release*7),16,a,{...p,color:i%2?p.trim:p.color});}glint(c,0,0,16,p,.35);
    }
    if(!reduced){for(let i=0;i<5;i++){const angle=i*2.399+kind.length*.31,r=22+release*(24+i*3),x=Math.cos(angle)*r,y=Math.sin(angle)*r*.8;c.save();c.globalAlpha*=Math.max(0,1-release)*(i%2?.65:.9);if(i%2)shard(c,x,y,5-release*2,angle,p);else glint(c,x,y,4-release*2,{...p,accent:i===0?p.trim:p.accent},angle);c.restore();}}
    c.restore();
  }

  function drawProjectile(c,g,p,{x,y,CW=90,CH=80,reducedMotion=false}={}){
    const o=origin(g,p);if(!o||![x,y,CW,CH].every(Number.isFinite)||CW<=0||CH<=0)return false;
    c.save();c.translate(x,y);const scale=Math.min(CW/90,CH/80);c.scale((p.speed<0?-1:1)*scale,scale);flight(c,o.kind,o.profile,g.time||0,reducedMotion);c.restore();return true;
  }
  const replacedEffects=new Set(['impact','slash','shadowSpike','flowerImpact','crimsonClaw','jellySpray','shieldRaise','shieldImpact','sheepHeal','stamp','timeStop','construct','charge','cleanse','reveal','tacticalBolt','blackFeatherShot','relocate','gulp']);
  const evolutionEffects=new Set(['crimsonClaw','charge','cleanse','reveal','construct','timeStop','blackFeatherShot','relocate']);
  function ownsEvolutionEffect(g,f){return evolutionEffects.has(f.kind)&&!!origin(g,f);}
  function drawEffect(c,g,f,{x,y,CW=90,CH=80,reducedMotion=false,point,layer='main'}={}){
    if(evolutionEffects.has(f.kind)!==(layer==='evolution'))return false;
    const o=origin(g,f);if(!o||!replacedEffects.has(f.kind)||![x,y,CW,CH].every(Number.isFinite)||CW<=0||CH<=0)return false;
    const q=clamp(1-f.ttl/Math.max(.001,f.total)),scale=Math.min(CW/90,CH/80),p=material(o.kind);
    c.save();c.globalAlpha*=Math.min(1,Math.max(0,1-q)*3);c.translate(x,y);c.scale(scale,scale);
    if(['blackFeatherShot','tacticalBolt'].includes(f.kind)&&point&&Number.isFinite(f.sourceX)){
      const start=point(f.sourceX,f.sourceLane??f.lane),travel=reducedMotion?1:Math.min(1,q*3),dx=(start.x-x)/scale,dy=(start.y-y)/scale;
      if(travel<1){c.save();c.translate(dx*(1-travel),dy*(1-travel));c.rotate(Math.atan2(-dy,-dx));flight(c,o.kind,p,g.time||0,reducedMotion);c.restore();}else burst(c,o.kind,p,q,reducedMotion);
    }else if(['crimsonClaw','jellySpray'].includes(f.kind)&&point&&Number.isFinite(f.endX)){
      const end=point(f.endX,f.lane),reach=Math.max(30,Math.min(CW*2.4/scale,Math.abs(end.x-x)/scale));
      for(let i=0;i<3;i++){if(f.kind==='crimsonClaw')slash(c,reach*.48,(i-1)*13,reach,15,-.12+(i-1)*.07,p);else{c.save();c.translate(reach*(.25+i*.29),0);c.scale(.75,.8);burst(c,'haiyue',p,q,reducedMotion);c.restore();}}
    }else if(f.kind==='relocate'&&point&&Number.isFinite(f.endX)){
      const end=point(f.endX,f.lane);burst(c,o.kind,p,q,reducedMotion);c.translate((end.x-x)/scale,(end.y-y)/scale);burst(c,'adler',p,q,reducedMotion);
    }else burst(c,o.kind,p,q,reducedMotion);
    if(f.kind==='stamp'){c.font='bold 15px sans-serif';c.fillStyle='#5a482f';c.textAlign='center';c.fillText('+'+(f.value??45),0,48);}
    c.restore();return f.kind!=='gulp'; // Keep the swallowed enemy's existing travel into the new jaws.
  }
  // Support characters without a separate combat effect (notably Fadeya) still
  // expose their real skill activation. This is action-gated, never an idle halo.
  function drawActivation(c,g,u,{x,y,h,CW=90,CH=80,reducedMotion=false}={}){
    if(!u||u.rank!==3||u.hp<=0||g.heldUnit===u||!profiles[u.kind]||!['fadeya','edgar','hania','elyms','exe','chaos'].includes(u.kind))return false;
    const s=sample(g,u,reducedMotion);if(s.blocked||s.action<=0||![x,y,h,CW,CH].every(Number.isFinite))return false;
    c.save();c.globalAlpha*=Math.min(.9,s.action*1.4);c.translate(x,y-h*.48);const k=Math.min(CW/110,CH/100);c.scale(k,k);burst(c,u.kind,profiles[u.kind],1-s.action,reducedMotion);c.restore();return true;
  }
  root.EibonRankFX=Object.freeze({draw,sample,profiles,attackStyles,skinMaterials,drawProjectile,drawEffect,drawActivation,origin,ownsEvolutionEffect});
})(typeof window!=='undefined'?window:globalThis);
