/* Cool-city scene atmosphere. Visual-only: never changes hazards, targeting or terrain. */
(function(root){
  'use strict';
  const TAU=Math.PI*2,cache=new WeakMap();
  const styles={
    rider:{ink:'#ee906b',shade:'#6d3549',motif:'embers'},
    whale:{ink:'#b7e8e4',shade:'#427d9b',motif:'tide'},
    morpheus:{ink:'#a593c6',shade:'#4b486d',motif:'roots'},
    blackBook:{ink:'#b2b8d1',shade:'#474866',motif:'chains'},
    bird:{ink:'#c6dfe1',shade:'#7693aa',motif:'feathers'},
    butterfly:{ink:'#c6abdf',shade:'#756093',motif:'butterflies'},
    serenetti:{ink:'#e4a5bc',shade:'#8a526f',motif:'roses'},
    musicKing:{ink:'#aca8dd',shade:'#514b79',motif:'beats'},
    arachne:{ink:'#dca8b0',shade:'#75405d',motif:'curtain'},
    mammon:{ink:'#dfc885',shade:'#87734e',motif:'coins'},
    debtCollector:{ink:'#d2b9d3',shade:'#795b7c',motif:'contracts'},
    boss:{ink:'#b4cac7',shade:'#527e82',motif:'cans'},
    parcelKing:{ink:'#dfba93',shade:'#846b56',motif:'parcels'},
    foreman:{ink:'#c6b8a6',shade:'#746f6d',motif:'cracks'}
  };
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);};
  function polygon(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();}
  function ellipse(c,x,y,rx,ry,angle=0,fill=false){c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),angle,0,TAU);fill?c.fill():c.stroke();}
  function stroke(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();}
  function page(c,x,y,s,rotation,seal=false){c.save();c.translate(x,y);c.rotate(rotation);c.beginPath();c.moveTo(-s*.5,-s*.7);c.lineTo(s*.35,-s*.7);c.lineTo(s*.5,-s*.5);c.lineTo(s*.5,s*.7);c.lineTo(-s*.5,s*.7);c.closePath();c.fill();c.stroke();for(let k=0;k<3;k++)stroke(c,[[-s*.27,-s*.32+k*s*.18],[s*.23,-s*.32+k*s*.18]]);if(seal)ellipse(c,s*.14,s*.4,s*.13,s*.13);c.restore();}
  function motif(c,type,x,y,s,t,seed){
    c.save();c.translate(x,y);c.rotate(Math.sin(seed*3)*.35);c.lineWidth=Math.max(1,s*.045);
    const pulse=.7+Math.sin(t*1.6+seed)*.15;
    if(type==='embers'){
      c.beginPath();c.moveTo(-s*.3,s*.6);c.quadraticCurveTo(-s*.6,-s*.05,-s*.08,-s*.6);c.quadraticCurveTo(-s*.03,-s*.1,s*.12,-s*.36);c.quadraticCurveTo(s*.7,s*.2,s*.3,s*.6);c.closePath();c.fill();
      for(let j=0;j<3;j++){const a=j*2.1+seed;ellipse(c,Math.sin(a)*s,s*(-.8-j*.5)-((t*11+j*7)%16),s*.06,s*.12,a,true);}
    }else if(type==='tide'){
      for(let j=0;j<3;j++){const yy=j*s*.2;c.beginPath();c.moveTo(-s,yy);c.bezierCurveTo(-s*.5,yy-s*.6,s*.35,yy+s*.5,s,yy-s*.1);c.stroke();}ellipse(c,s*.6,-s*.5,s*.07,s*.1,0,true);
    }else if(type==='roots'){
      for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(-s*.7,s);c.bezierCurveTo(s*(j*.2-.3),s*.1,s*(j*.7),-s*.5,s*(j*.9),-s);c.stroke();for(let k=0;k<3;k++){const yy=s*(.45-k*.4);stroke(c,[[-s*.2,yy],[s*(j*.6+.2),yy-s*.2]]);}}
    }else if(type==='chains'){
      for(let j=-2;j<3;j++){c.save();c.translate(j*s*.32,j*s*.46);c.rotate(j%2?.45:-.25);ellipse(c,0,0,s*.16,s*.3);c.restore();}page(c,s*.8,-s*.3,s*.5,.35);
    }else if(type==='feathers'){
      c.rotate(-.65);c.beginPath();c.moveTo(0,s);c.quadraticCurveTo(-s*.7,-s*.05,0,-s);c.quadraticCurveTo(s*.8,-s*.1,0,s);c.fill();stroke(c,[[0,s],[0,-s*.8]]);for(let j=0;j<4;j++)stroke(c,[[0,-s*.5+j*s*.3],[s*.32,-s*.75+j*s*.3]]);
    }else if(type==='butterflies'){
      const wing=s*(.5+Math.sin(t*4+seed)*.12);ellipse(c,-wing*.65,-s*.13,wing,s*.53,-.6,true);ellipse(c,wing*.65,-s*.13,wing,s*.53,.6,true);ellipse(c,-s*.25,s*.4,s*.28,s*.34,.5,true);ellipse(c,s*.25,s*.4,s*.28,s*.34,-.5,true);stroke(c,[[0,-s*.5],[0,s*.55]]);
    }else if(type==='roses'){
      for(let j=0;j<5;j++){const a=j*TAU/5;ellipse(c,Math.cos(a)*s*.25,Math.sin(a)*s*.25,s*.45,s*.27,a,true);}c.beginPath();c.arc(0,0,s*.21,0,Math.PI*1.6);c.stroke();stroke(c,[[0,s*.5],[-s*.2,s*1.15],[s*.3,s*.95]]);
    }else if(type==='beats'){
      for(let j=-3;j<=3;j++){const height=s*(.25+Math.abs(Math.sin(t*2.4+j*.7+seed))*.7);c.fillRect(j*s*.2,-height,s*.1,height*2);}stroke(c,[[-s*.9,s],[s*.9,s]]);
    }else if(type==='curtain'){
      for(let j=0;j<4;j++){const r=s*(.3+j*.25);c.beginPath();c.arc(-s,-s,r*2,0,Math.PI*.5);c.stroke();}for(let j=0;j<5;j++){const a=j*Math.PI/8;stroke(c,[[-s,-s],[-s+Math.cos(a)*s*2,-s+Math.sin(a)*s*2]]);}
    }else if(type==='coins'){
      ellipse(c,0,0,s*.7,s*.7,0,true);ellipse(c,0,0,s*.49,s*.49);stroke(c,[[-s*.25,0],[s*.25,0]]);stroke(c,[[0,-s*.3],[0,s*.3]]);page(c,s*.9,s*.4,s*.5,.4);
    }else if(type==='contracts'){
      page(c,0,0,s,.15,true);stroke(c,[[s*.2,s*.7],[s*.2,s],[s*.45,s*.82],[s*.7,s*1.1]]);
    }else if(type==='cans'){
      c.rotate(.35);c.beginPath();c.roundRect(-s*.38,-s*.6,s*.76,s*1.2,s*.15);c.fill();c.stroke();ellipse(c,0,-s*.58,s*.35,s*.09);stroke(c,[[-s*.3,-s*.1],[s*.3,s*.1]]);ellipse(c,s*.72,s*.6,s*.2,s*.06,.5);
    }else if(type==='parcels'){
      c.beginPath();c.rect(-s*.6,-s*.45,s*1.2,s*.9);c.fill();c.stroke();stroke(c,[[0,-s*.45],[0,s*.45]]);stroke(c,[[-s*.6,-s*.15],[s*.6,-s*.15]]);stroke(c,[[-s*.6,s*.8],[s*.8,s*.8]]);ellipse(c,-s*.3,s,s*.08,s*.08,0,true);ellipse(c,s*.35,s,s*.08,s*.08,0,true);
    }else if(type==='cracks'){
      stroke(c,[[-s,s*.5],[-s*.35,s*.3],[-s*.1,-s*.2],[s*.3,0],[s*.8,-s*.7]]);stroke(c,[[-s*.1,-s*.2],[-s*.4,-s*.7]]);stroke(c,[[s*.3,0],[s*.6,s*.4]]);for(let j=0;j<4;j++)c.fillRect(Math.sin(j+seed)*s,Math.cos(j*2+seed)*s,s*.09,s*.06);
    }
    c.restore();return pulse;
  }
  function collect(game,state){
    const time=game.time||0,live=new Set(),responses=new Map(),dt=Math.max(0,Math.min(.25,time-(state.lastTime??time)));state.lastTime=time;
    for(const e of game.enemies||[])if(e.hp>0&&styles[e.kind]){
      live.add(e.kind);if(!state.active.has(e.kind))state.active.set(e.kind,{start:Number.isFinite(e.entryStarted)?Math.min(time,e.entryStarted):time-.7,end:null,response:0});else state.active.get(e.kind).end=null;
      const windup=e.windup>0?.2+.45*clamp(1-e.windup/(e.windupTotal||e.windup)):0;
      const release=e.motion==='skill'&&e.motionUntil>time?.75:0;
      responses.set(e.kind,Math.max(responses.get(e.kind)||0,windup,release));
    }
    for(const f of game.effects||[])if(f.kind==='bossPulse'&&styles[f.boss]&&f.ttl>0&&!f.normal)responses.set(f.boss,Math.max(responses.get(f.boss)||0,clamp(f.ttl/(f.total||1))));
    // Some scripted encounters set environment just before creating the body.
    if(game.environment&&styles[game.environment]&&!(game.enemies||[]).some(e=>e.kind===game.environment&&e.hp<=0)){live.add(game.environment);if(!state.active.has(game.environment))state.active.set(game.environment,{start:game.environmentStarted??time-.7,end:null,response:0});}
    for(const [kind,s]of state.active){if(!live.has(kind)&&s.end===null)s.end=time;s.response=Math.max(responses.get(kind)||0,(s.response||0)*Math.exp(-dt*3));if(s.end!==null&&time-s.end>=1.6)state.active.delete(kind);}
    return [...state.active].map(([kind,s])=>({kind,alpha:clamp((time-s.start)/1.6)*(s.end===null?1:clamp(1-(time-s.end)/1.6)),entryPhase:clamp((time-s.start)/2.8),response:s.response||0}));
  }
  function haze(c,x,y,rx,ry,color,opacity){
    c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=opacity;
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.45,color+'c0');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function rootStem(c,x,y,dir,size,seed){
    // A tapered, crooked root growing from the curb; short branches follow its bend.
    c.save();c.translate(x,y);c.scale(dir,1);c.fillStyle='#343044';c.strokeStyle='#54465f';
    c.beginPath();c.moveTo(-size*.22,0);c.bezierCurveTo(size*.08,-size*.22,-size*.15,-size*.48,size*.16,-size*.67);c.bezierCurveTo(size*.35,-size*.78,size*.12,-size*.9,size*.28,-size);c.bezierCurveTo(size*.2,-size*.69,size*.5,-size*.78,size*.25,-size*.54);c.bezierCurveTo(size*.05,-size*.32,size*.2,-size*.15,size*.1,0);c.closePath();c.fill();
    c.lineWidth=2.2;for(let j=0;j<3;j++){const yy=-size*(.25+j*.18),sgn=j%2?-1:1;c.beginPath();c.moveTo(size*.08,yy);c.quadraticCurveTo(size*(.15+sgn*.15),yy-size*.07,size*(.12+sgn*.35),yy-size*.19);c.stroke();}c.restore();
  }
  function atmosphere(c,kind,projection,{W,H,response=0,entryPhase=1,reducedMotion=false},t,alpha){
    const top=projection.point(0,0).y,bottom=projection.point(0,5).y,scale=W/1440,d=styles[kind];
    c.save();c.globalAlpha=alpha;
    // Whole-street light is continuous: skyline, shop, kerb and floor share feathered colour.
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,d.shade+'72');sky.addColorStop(.22,d.shade+'2c');sky.addColorStop(.48,d.shade+'09');sky.addColorStop(.78,d.shade+'19');sky.addColorStop(1,d.shade+'00');c.fillStyle=sky;c.fillRect(0,0,W,H);
    haze(c,W*.72,top*.55,W*.57,H*.32,d.ink,.07+response*.045);
    if(!reducedMotion&&entryPhase>0&&entryPhase<1){
      // A single diffuse arrival sweep. It is light, not a damage ring or fake telegraph.
      const x=W*(1.15-entryPhase*1.4),spread=W*.32,wave=c.createLinearGradient(x-spread,0,x+spread,0);
      wave.addColorStop(0,d.ink+'00');wave.addColorStop(.5,d.ink+'75');wave.addColorStop(1,d.ink+'00');c.save();c.globalAlpha=alpha*Math.sin(entryPhase*Math.PI)*.2;c.fillStyle=wave;c.fillRect(0,0,W,H);c.restore();
    }
    if(response>.01){haze(c,W*.01,H*.46,W*.35,H*.55,d.ink,response*.12);haze(c,W*.99,H*.4,W*.29,H*.5,d.ink,response*.15);}
    if(kind==='rider'){
      haze(c,W*.08,H*.45,W*.27,H*.47,'#ed714d',.25);haze(c,W*.95,H*.39,W*.19,H*.5,'#b95542',.21);
      const clusters=[[W*.11,bottom-18*scale,80,170],[W*.92,top+190*scale,65,190],[W*.70,top-15*scale,145,110]];
      for(let q=0;q<clusters.length;q++){const [cx,cy,spread,rise]=clusters[q];for(let i=0;i<14;i++){
        const seed=i+q*23,p=(t*.065+random(seed*7))%1,x=cx+(random(seed*3)-.5)*spread*scale+Math.sin(t*.7+seed)*9*scale,y=cy-p*rise*scale,s=(1+random(seed*19)*2.4)*scale;
        c.globalAlpha=alpha*(.2+Math.sin(p*Math.PI)*.65);c.fillStyle=i%3?'#f2c180':'#a75443';ellipse(c,x,y,s*.6,s*1.6,.3,true);
      }}
    }else if(kind==='morpheus'){
      haze(c,W*.04,H*.53,W*.31,H*.43,'#3f345c',.45);haze(c,W*.98,H*.47,W*.26,H*.44,'#40354e',.4);
      for(let i=0;i<5;i++){
        const side=i%2,cx=side?W*.95:W*.09,cy=top+(bottom-top)*(.45+(i/5)*.55),drift=Math.sin(t*.23+i)*W*.027;
        haze(c,cx+drift,cy, W*(.19+i*.009),H*.055,'#8d7ca8',.35);
      }
      c.globalAlpha=alpha*.58;rootStem(c,projection.point(0,4.5).x-25*scale,bottom-24*scale,1,120*scale,1);rootStem(c,projection.point(11,3.9).x+42*scale,bottom-30*scale,-1,160*scale,2);rootStem(c,W*.05,bottom+45*scale,1,80*scale,3);
    }else if(kind==='whale'){
      haze(c,W*.62,top*.2,W*.75,H*.4,'#8cc9d7',.22);haze(c,W*.98,H*.45,W*.22,H*.55,'#3a8aa5',.31);
      c.save();const coast=projection.corners(11.15,14,-1,6);polygon(c,coast);c.clip();
      for(let j=0;j<5;j++){const yy=top+j*H*.13+(t*7)%35*scale;c.globalAlpha=alpha*(.12+j*.035);c.strokeStyle=j%2?'#c4e7e5':'#4d91a4';c.lineWidth=(6+j*2)*scale;c.beginPath();c.moveTo(W*.83,yy);c.bezierCurveTo(W*.92,yy+22*scale,W*.96,yy-12*scale,W*1.03,yy+30*scale);c.stroke();}c.restore();
    }else if(kind==='blackBook'){
      haze(c,W*.03,H*.32,W*.27,H*.5,'#3c3e58',.35);haze(c,W*.96,H*.36,W*.22,H*.5,'#414357',.26);
      // Only two hanging chain groups, connected to architecture rather than a stamped border.
      for(const side of [0,1]){const x=side?W*.93:W*.19,start=side?top-85*scale:top-45*scale,n=side?8:6;c.strokeStyle='#73798e';c.lineWidth=2.1*scale;c.globalAlpha=alpha*.6;for(let j=0;j<n;j++){const sway=Math.sin(t*.7+j*.16+side)*4*scale;ellipse(c,x+sway,start+j*15*scale,5.2*scale,10*scale,j%2?.3:-.1);}}
      for(let j=0;j<7;j++){const side=j%2,p=(t*.035+random(j*9))%1,x=(side?W*.93:W*.12)+Math.sin(p*TAU+j)*W*.035,y=top+(bottom-top)*p,turn=Math.sin(t*.8+j*2);c.save();c.globalAlpha=alpha*(.45+Math.sin(p*Math.PI)*.35);c.translate(x,y);c.scale(.35+Math.abs(turn)*.65,1);c.fillStyle='#d3cec3';c.strokeStyle='#6a6878';c.lineWidth=1.2*scale;page(c,0,0,(13+random(j)*9)*scale,Math.sin(t*.5+j)*.4,true);c.restore();}
    }else{
      haze(c,W*.02,H*.4,W*.22,H*.43,d.shade,.20);haze(c,W*.98,H*.47,W*.18,H*.43,d.shade,.17);
      if(kind==='bird'){
        for(let j=0;j<4;j++){const y=top*(.25+j*.19)+Math.sin(t*.3+j)*8*scale,drift=(t*13+j*97)%(W*.9);c.globalAlpha=alpha*(.12+j*.025);c.strokeStyle='#d8e7df';c.lineWidth=(1.5+j*.3)*scale;c.beginPath();c.moveTo(-W*.2+drift,y);c.bezierCurveTo(W*.05+drift,y+15*scale,W*.12+drift,y-22*scale,W*.3+drift,y-7*scale);c.stroke();}
      }else if(kind==='butterfly'){
        haze(c,W*.08,bottom*.62,W*.22,H*.24,'#b3a0c8',.22);haze(c,W*.96,top*.7,W*.28,H*.3,'#87afb9',.2);
        for(let j=0;j<13;j++){const side=j%2,x=(side?W*.94:W*.11)+Math.sin(t*.23+j)*W*.035,y=top+random(j*9)*(bottom-top);c.globalAlpha=alpha*(.2+random(j)*.2);c.fillStyle=j%3?'#cdbadb':'#abcdd2';ellipse(c,x,y,1.4*scale,1.4*scale,0,true);}
      }else if(kind==='serenetti'){
        haze(c,W*.10,top,W*.28,H*.42,'#cf819b',.23);haze(c,W*.98,top+80*scale,W*.24,H*.45,'#a35d7c',.23);
        for(let j=0;j<9;j++){const p=(t*.035+random(j*7))%1,x=(j%2?W*.94:W*.1)+Math.sin(p*TAU+j)*W*.032,y=top+p*(bottom-top);c.globalAlpha=alpha*.42;c.fillStyle='#d3a0b3';ellipse(c,x,y,(2.5+random(j)*3)*scale,2*scale,t*.4+j,true);}
      }else if(kind==='musicKing'){
        for(let j=0;j<7;j++){const beat=.35+Math.sin(t*1.7+j*.8)*.25,h=H*(.2+random(j*8)*.25);haze(c,W*(.12+j*.13),top*.45,12*scale,h,'#a8abd5',.13+beat*.13+response*.07);}
      }else if(kind==='arachne'){
        haze(c,W*.03,top*.5,W*.25,H*.48,'#652f4d',.3);haze(c,W*.97,top*.5,W*.25,H*.48,'#652f4d',.3);
        for(let j=0;j<4;j++){c.globalAlpha=alpha*.13;c.strokeStyle='#d6b5bc';c.lineWidth=1*scale;c.beginPath();c.moveTo(W*.02,top*(.1+j*.16));c.bezierCurveTo(W*.28,top*(1+j*.1),W*.7,top*(.7+j*.14),W*.98,top*(.1+j*.15));c.stroke();}
      }else if(kind==='mammon'||kind==='debtCollector'){
        haze(c,W*.04,H*.36,W*.32,H*.42,kind==='mammon'?'#c3a160':'#8d728d',.22);
        for(let j=0;j<7;j++){const p=(t*.022+random(j*17))%1,x=(j%2?W*.95:W*.1)+Math.sin(t*.18+j)*W*.035,y=top+p*(bottom-top);c.globalAlpha=alpha*.23;c.strokeStyle=d.ink;c.lineWidth=1.3*scale;stroke(c,[[x-3*scale,y],[x+3*scale,y]]);stroke(c,[[x,y-3*scale],[x,y+3*scale]]);}
      }else if(kind==='foreman'||kind==='boss'||kind==='parcelKing'){
        for(let j=0;j<5;j++){const side=j%2,cx=(side?W*.92:W*.13)+Math.sin(t*.19+j)*W*.025,cy=bottom-14*scale-j*12*scale;haze(c,cx,cy,W*(.09+random(j)*.08),H*.035,kind==='foreman'?'#a89e8d':d.ink,.1+random(j)*.08);}
      }
    }
    c.restore();
  }
  function render(c,game,projection,opts,active){
    const {W,H,reducedMotion}=opts,time=reducedMotion?0:game.time||0,scale=Math.min(W/1440,H/810),count=active.length;
    c.clearRect(0,0,W,H);if(!count)return;
    const top=projection.point(0,0).y,bottom=projection.point(0,5).y;
    for(let a=0;a<count;a++){
      const {kind,alpha,entryPhase,response}=active[a],d=styles[kind];if(alpha<=0)continue;
      const weight=1/(1+(count-1)*.9),breath=reducedMotion?1:.96+Math.sin(time*.62+a*1.7)*.04,strength=alpha*weight*breath;
      atmosphere(c,kind,projection,{...opts,response:reducedMotion?response*.25:response,entryPhase},time,strength);
      c.save();c.globalAlpha=strength;
      // A few irregular accents; natural atmosphere carries the scene instead of a tiled border.
      const n=['rider','whale','morpheus','blackBook'].includes(kind)?0:count>2?3:5;
      for(let i=0;i<n;i++){
        const side=random(i*13+a*17)>.47,seed=i*1.37+a*6.7,row=.25+random(i*7+a+3)*4.4;
        const edge=projection.point(side?11:0,row),s=(22+random(i+a*41)*15)*scale;
        const drift=reducedMotion?0:Math.sin(time*.5+seed)*5*scale;
        const x=edge.x+(side?1:-1)*(22+random(i*3+a)*38)*scale+drift,y=edge.y+Math.sin(seed)*14*scale;
        c.globalAlpha=strength*(.36+random(i*17)*.20);c.strokeStyle=d.shade;c.fillStyle=d.ink+'bb';motif(c,d.motif,x,y,s,time,seed);
      }
      // Distinct wide-scale outlines anchor the atmosphere to the entire street.
      c.globalAlpha=strength*.28;c.strokeStyle=d.shade;c.lineWidth=1.5*scale;c.fillStyle=d.shade+'35';
      if(d.motif==='curtain'||d.motif==='roses'){
        const l=projection.point(0,0),r=projection.point(11,0);c.beginPath();c.moveTo(l.x-45*scale,top-58*scale);c.bezierCurveTo(W*.4,top+25*scale,W*.65,top+25*scale,r.x+45*scale,top-58*scale);c.stroke();
      }else if(d.motif==='beats'||d.motif==='parcels'){
        for(const side of [0,11]){const p=projection.point(side,0),q=projection.point(side,5);stroke(c,[[p.x+(side?12:-12)*scale,p.y],[q.x+(side?12:-12)*scale,q.y]]);}
      }else if(d.motif==='roots'||d.motif==='cracks'){
        for(const side of [0,11]){const p=projection.point(side,4.9);c.beginPath();c.moveTo(p.x,bottom);c.bezierCurveTo(p.x+(side?-60:60)*scale,bottom-70*scale,p.x+(side?35:-35)*scale,bottom-130*scale,p.x+(side?10:-10)*scale,bottom-200*scale);c.stroke();}
      }
      c.restore();
    }
    // Feather the density continuously through the playing area; never cut out a polygon/rectangle.
    const center=projection.point(5.5,2.5),rx=(projection.point(11,2.5).x-projection.point(0,2.5).x)*.69,ry=(bottom-top)*.88;
    c.save();c.globalCompositeOperation='destination-out';c.translate(center.x,center.y);c.scale(rx,ry);
    const clear=c.createRadialGradient(0,0,0,0,0,1);clear.addColorStop(0,'rgba(0,0,0,.86)');clear.addColorStop(.3,'rgba(0,0,0,.82)');clear.addColorStop(.62,'rgba(0,0,0,.50)');clear.addColorStop(.83,'rgba(0,0,0,.18)');clear.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=clear;c.fillRect(-1,-1,2,2);c.restore();
  }
  function draw(ctx,game,projection,opts){
    if(root.EibonBossScene)return root.EibonBossScene.drawAmbient(ctx,game,projection,opts);
    if(!game||!projection||!ctx)return;let state=cache.get(game);
    if(!state){const canvas=document.createElement('canvas');state={canvas,ctx:canvas.getContext('2d'),active:new Map(),key:''};cache.set(game,state);}
    const active=collect(game,state),time=game.time||0,key=[opts.W,opts.H,opts.reducedMotion?0:Math.floor(time*12),opts.reducedMotion,active.map(v=>[v.kind,Math.round(v.alpha*24),Math.round(v.response*24),opts.reducedMotion?0:Math.round(v.entryPhase*30)].join(':')).join(',')].join('|');
    if(state.key!==key){state.key=key;if(state.canvas.width!==Math.ceil(opts.W)||state.canvas.height!==Math.ceil(opts.H)){state.canvas.width=Math.ceil(opts.W);state.canvas.height=Math.ceil(opts.H);}render(state.ctx,game,projection,opts,active);}
    if(active.length)ctx.drawImage(state.canvas,0,0);
  }
  function shoreSurf(c,points,{time,CW,CH,left,right,top,bottom,alpha,texture}){
    // Sample the existing water polygon; animated crests never move its gameplay boundary.
    const bank=[];
    for(let i=0;i<=42;i++){
      const y=top+(bottom-top)*(.025+i/42*.95),hits=[];
      for(let j=0;j<points.length;j++){
        const a=points[j],b=points[(j+1)%points.length];
        if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))hits.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
      }
      bank.push({x:hits.length?Math.min(...hits):left,y});
    }
    c.save();c.lineJoin='round';c.lineCap='round';
    const depth=c.createLinearGradient(left,0,right,0);depth.addColorStop(0,'#9cd5d531');depth.addColorStop(.38,'#5bb8c927');depth.addColorStop(1,'#173d5b4a');c.fillStyle=depth;c.fillRect(left,top,right-left,bottom-top);
    for(let wave=0;wave<2;wave++){
      const phase=(time*.21+wave/2)%1,fade=Math.pow(Math.sin(phase*Math.PI),.65),spread=CW*(.015+(1-phase)*.36),front=[];
      for(let i=0;i<bank.length;i++){const q=bank[i],u=i/42,scallop=Math.sin(u*29-time*.85+wave)*CH*.035+Math.sin(u*71+wave*3)*CH*.018;front.push({x:q.x+spread+scallop,y:q.y});}
      // A translucent sloping wave face, folded over a narrow bright crest.
      c.globalAlpha=alpha*fade*.32;c.fillStyle=wave%2?'#83cfd1':'#68b9c5';c.beginPath();front.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));for(let i=front.length-1;i>=0;i--){const q=front[i];c.lineTo(q.x+CH*(.1+.055*Math.sin(i*.5+wave)),q.y);}c.closePath();c.fill();
      if(texture?.complete&&texture.naturalWidth){
        c.globalAlpha=alpha*fade*(wave?.58:.85);
        const sh=texture.naturalHeight/42;
        for(let i=0;i<42;i++){
          const q=front[i],next=front[i+1],sy=(i*sh+time*18+wave*417)%texture.naturalHeight,first=Math.min(sh,texture.naturalHeight-sy),w=CW*(.65+.07*Math.sin(i*.5+time)),h=next.y-q.y+1;
          c.drawImage(texture,265,sy,505,first,q.x-CH*.018,q.y,w,h*first/sh);
          if(first<sh)c.drawImage(texture,265,0,505,sh-first,q.x-CH*.018,q.y+h*first/sh,w,h*(1-first/sh));
        }
      }
      for(let chunk=0;chunk<9;chunk++){
        const start=chunk*5,end=Math.min(42,start+3+(chunk%3===0?1:0));if(start>=42)continue;
        c.beginPath();for(let i=start;i<=end;i++){const q=front[i];i===start?c.moveTo(q.x,q.y):c.lineTo(q.x,q.y);}
        c.globalAlpha=alpha*fade*(.18+randFoam(chunk+wave)*.16);c.strokeStyle='#b8ebe6';c.lineWidth=CH*.04;c.stroke();c.strokeStyle='#f1faf0';c.lineWidth=CH*.016;c.stroke();
      }
      c.fillStyle='#effcf1';
      for(let i=0;i<27;i++){const idx=Math.floor(randFoam(i*7+wave)*41),q=front[idx],r=CH*(.008+randFoam(i+19)*.012);c.globalAlpha=alpha*fade*(.25+randFoam(i)*.4);ellipse(c,q.x+(randFoam(i*13)-.25)*CH*.12,q.y+(randFoam(i*17)-.5)*CH*.15,r,r*.7,0,true);}
    }
    // Irregular, broken wash at the fixed shore ties the rolling crests to land.
    c.strokeStyle='#d9f4e5';c.lineWidth=CH*.025;c.globalAlpha=alpha*.3;
    for(let i=1;i<40;i+=4){const a=bank[i],b=bank[i+2];c.beginPath();c.moveTo(a.x+CH*.025,a.y);c.quadraticCurveTo((a.x+b.x)/2+CH*.06,(a.y+b.y)/2,b.x+CH*.025,b.y);c.stroke();}
    c.restore();
  }
  const randFoam=n=>random(n+79.13);
  function poolFoam(c,points,time,CW,CH,alpha){
    const center=points.reduce((a,p)=>({x:a.x+p.x/points.length,y:a.y+p.y/points.length}),{x:0,y:0});
    c.save();c.lineCap='round';
    for(let side=0;side<points.length;side++){
      const a=points[side],b=points[(side+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),n=Math.max(3,Math.ceil(length/(CW*.3)));
      for(let j=0;j<n;j++){
        const u=(j+.15)/n,v=Math.min(.98,u+.56/n),phase=.5+.5*Math.sin(time*1.6+j*.8+side),inset=.012+phase*.035;
        const point=f=>{const x=a.x+dx*f,y=a.y+dy*f;return {x:x+(center.x-x)*inset,y:y+(center.y-y)*inset};},p=point(u),q=point(v);
        c.globalAlpha=alpha*(.45+phase*.25);c.strokeStyle='#e0fff0';c.lineWidth=CH*.022;c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo((p.x+q.x)/2-dy/Math.max(1,length)*CH*.025,(p.y+q.y)/2+dx/Math.max(1,length)*CH*.025,q.x,q.y);c.stroke();
        if(j%2===0){c.fillStyle='#d8f9eb';ellipse(c,q.x,q.y,CH*.016,CH*.011,0,true);}
      }
    }
    c.restore();
  }
  function fillSea(ctx,game,points,opts={}){
    if(!points?.length)return;const alpha=clamp(opts.alpha??1),time=opts.reducedMotion?0:game.time||0,CW=opts.CW||80,CH=opts.CH||85;
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const width=right-left,height=bottom-top,area=width*height/(CW*CH),seed=Math.round(top/CH)*37+11;
    const bank=(opts.naturalBank||opts.raid)&&points.length===4,margin=CW*(opts.raid?.4:4),period=width+margin*2;
    // The fixed channels share the side pond's ink-blue depths and pale concrete lip.
    // Slightly uneven banks remain inside the playable water cells; targets never move.
    const contour=[];
    if(bank){
      const at=(u,v)=>({x:(points[0].x*(1-u)+points[1].x*u)*(1-v)+(points[3].x*(1-u)+points[2].x*u)*v,y:top+height*v});
      for(let i=0;i<=24;i++){const u=i/24;contour.push(at(u,.026+Math.sin(u*13+seed)*.013+Math.sin(u*29+seed*.3)*.007));}
      for(let i=24;i>=0;i--){const u=i/24;contour.push(at(u,.963+Math.sin(u*11+seed*.4)*.018+Math.sin(u*23)*.006));}
    }
    const path=()=>{if(!bank){polygon(ctx,points);return;}const n=contour.length;ctx.beginPath();ctx.moveTo((contour[n-1].x+contour[0].x)/2,(contour[n-1].y+contour[0].y)/2);for(let i=0;i<n;i++){const a=contour[i],b=contour[(i+1)%n];ctx.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);}ctx.closePath();};
    ctx.save();ctx.globalAlpha*=alpha;
    if(bank&&!opts.raid){path();ctx.lineJoin='round';ctx.strokeStyle='#c1cbd0';ctx.lineWidth=CH*.085;ctx.stroke();ctx.strokeStyle='#365165';ctx.lineWidth=CH*.047;ctx.stroke();}
    path();ctx.clip();
    const depth=ctx.createLinearGradient(0,top,0,bottom);
    depth.addColorStop(0,'#285267');depth.addColorStop(.12,'#2d6679');depth.addColorStop(.43,'#347b89');depth.addColorStop(.77,'#397f8b');depth.addColorStop(1,'#4d929b');ctx.fillStyle=depth;ctx.fillRect(left,top,width,height);
    if(opts.surfaceTexture?.complete&&opts.surfaceTexture.naturalWidth){ctx.save();ctx.globalAlpha*=.22;const drift=Math.sin(time*.17)*CW*.18;ctx.drawImage(opts.surfaceTexture,left-CW*.2+drift,top-CH*.1,width+CW*.4,height+CH*.2);ctx.restore();}
    if(opts.raid){
      const glow=ctx.createRadialGradient(left+width*.48,top+height*.48,0,left+width*.5,top+height*.5,width*.6);
      glow.addColorStop(0,'#65c9d05a');glow.addColorStop(1,'#28668100');ctx.fillStyle=glow;ctx.fillRect(left,top,width,height);
      // Short, travelling caustic branches read as a pooled wave, not a blue floor decal.
      ctx.strokeStyle='#b3f2e64d';ctx.lineWidth=Math.max(1,CH*.012);
      for(let i=0;i<13;i++){const u=random(seed+i*13),v=random(seed+i*21),x=left+width*u,y=top+height*v,phase=time*.8+i;ctx.beginPath();ctx.moveTo(x-CW*.14,y);ctx.quadraticCurveTo(x+Math.sin(phase)*CW*.08,y-CH*.065,x+CW*.15,y+CH*.025);ctx.moveTo(x,y-CH*.025);ctx.lineTo(x+CW*.04,y-CH*.1);ctx.stroke();}
    }
    const travel=(i,speed)=>left-margin+(random(i)*period+time*speed)%period;
    // Large submerged color fields and broken reflections follow one current at different speeds.
    const surfaces=Math.min(36,Math.max(opts.raid?14:9,Math.ceil(area*.9)+5));
    for(let i=0;i<surfaces;i++){
      const k=seed+i*7.19,x=travel(k,5+(i%3)*1.2),y=top+height*(.08+random(k+3)*.87),length=CW*(opts.raid?.35+random(k+6)*1.5:1.2+random(k+6)*3.8),thick=CH*(.035+random(k+8)*.14),bend=(random(k+12)-.5)*CH*.22;
      ctx.fillStyle=i%4===0?'#234e6890':i%4===1?'#6aa6a66b':i%4===2?'#89b5ae44':'#295f7366';
      ctx.beginPath();ctx.moveTo(x-length*.5,y);ctx.bezierCurveTo(x-length*.23,y-thick+bend,x+length*.03,y-thick*.7-bend,x+length*.5,y);
      ctx.bezierCurveTo(x+length*.14,y+thick*.35+bend,x-length*.23,y+thick*.8-bend,x-length*.5,y);ctx.closePath();ctx.fill();
    }
    // Reflections break into unequal curves, rather than identical lines aligned with tiles.
    const ripples=Math.min(40,Math.max(opts.raid?18:8,Math.ceil(area*.8)+5));ctx.lineCap='round';ctx.lineJoin='round';
    for(let i=0;i<ripples;i++){
      const k=seed*2+i*11.43,x=travel(k,8.5+(i%3)*1.3),y=top+height*(.11+random(k+1)*.78),length=CW*(.18+random(k+3)*1.04),bend=CH*(.018+random(k+6)*.052)*(i%3===0?-1:1),sway=Math.sin(time*.7+k)*CH*.012;
      ctx.lineWidth=Math.max(1.15,CH*(i%4===0?.027:.016));ctx.strokeStyle=i%4===0?'#d1e5daaa':'#9fccc7a6';
      ctx.beginPath();ctx.moveTo(x-length*.5,y+sway);ctx.bezierCurveTo(x-length*.15,y+bend+sway,x+length*.2,y+bend*.7+sway,x+length*.5,y-bend*.22+sway);ctx.stroke();
      if(i%3===0){ctx.strokeStyle='#d2e8dc70';ctx.lineWidth=Math.max(1,CH*.012);ctx.beginPath();ctx.moveTo(x-length*.12,y+CH*.047);ctx.quadraticCurveTo(x+length*.05,y+CH*.047+bend*.55,x+length*.26,y+CH*.04);ctx.stroke();}
    }
    // Faint broad rings and their short trailing reflections make the surface read as liquid.
    for(let i=0;i<Math.min(9,Math.ceil(area*.24)+2);i++){
      const k=seed+i*31.7,p=(time*.13+random(k))%1,x=travel(k,6.2),y=top+height*(.24+random(k+2)*.5),rx=CW*(.13+p*.18),ry=CH*(.025+p*.035);
      ctx.globalAlpha=alpha*Math.sin(p*Math.PI)*.28;ctx.strokeStyle='#d5e4d6';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,.18,Math.PI*.84);ctx.stroke();ctx.beginPath();ctx.ellipse(x,y+CH*.03,rx*.64,ry*.68,0,Math.PI*1.1,Math.PI*1.8);ctx.stroke();
    }
    ctx.globalAlpha=alpha;
    if(bank){
      path();ctx.strokeStyle=opts.raid?'#90e7e092':'#213e596e';ctx.lineWidth=CH*(opts.raid?.028:.11);ctx.stroke();
      // Lit lower lip is deliberately broken; continuous white rectangles look like floor paint.
      ctx.strokeStyle='#b3d9d1';ctx.lineWidth=CH*.019;
      for(let i=0;i<6;i++){const u=.035+i*.16,span=.055+random(seed+i)*.06;const a=contour[24+Math.round((1-u)*24)],b=contour[24+Math.round((1-Math.min(.98,u+span))*24)];if(a&&b){ctx.beginPath();ctx.moveTo(a.x,a.y-CH*.024);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-CH*.047,b.x,b.y-CH*.022);ctx.stroke();}}
    }
    if(opts.coast)shoreSurf(ctx,points,{time,CW,CH,left,right,top,bottom,alpha,texture:opts.shoreTexture});
    else if(opts.raid)poolFoam(ctx,points,time,CW,CH,alpha);
    ctx.restore();
    if(opts.foam&&!bank&&!opts.coast){ctx.save();ctx.globalAlpha*=alpha*.72;ctx.lineWidth=1.6;ctx.strokeStyle='#c6e7df';polygon(ctx,points);ctx.stroke();ctx.restore();}
  }
  function drawWaterArea(ctx,game,projection,opts){fillSea(ctx,game,projection.corners(opts.x1,opts.x2,opts.row1,opts.row2),opts);}
  function drawTideFront(ctx,game,projection,opts){
    const {front,row1,row2}=opts,CH=opts.CH||85,time=opts.reducedMotion?0:game.time||0;ctx.save();ctx.globalAlpha*=opts.alpha??1;
    for(let j=0;j<3;j++){const points=[];for(let k=0;k<=16;k++){const row=row1+(row2-row1)*k/16;points.push(projection.point(front+j*.1+Math.sin(row*7+time)*.035,row));}ctx.strokeStyle=j===0?'#d9f0e6':j===1?'#9dd2d0':'#4c8b9f';ctx.lineWidth=CH*(j===0?.065:.04);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}ctx.restore();
  }
  function drawWake(ctx,game,entity,{x,y,width=40,reducedMotion=false,submerged=false}){
    const t=reducedMotion?0:game.time||0,phase=(t*.55+(entity.id||0)*.173)%1;
    ctx.save();ctx.strokeStyle=submerged?'#9acfd2':'#d2e9df';ctx.lineWidth=1.5;
    for(let j=0;j<2;j++){const p=(phase+j*.5)%1;ctx.globalAlpha=(submerged?.36:.55)*(1-p*.65);ctx.beginPath();ctx.ellipse(x,y,width*(.8+p*.25),width*(.15+p*.065),0,Math.PI*.12,Math.PI*.91);ctx.stroke();}
    if(!submerged){ctx.globalAlpha=.5;ctx.beginPath();ctx.ellipse(x,y+1,width*.75,width*.13,0,Math.PI*1.12,Math.PI*1.86);ctx.stroke();}ctx.restore();
  }
  root.EibonTerrainFX={draw,fillSea,drawWaterArea,drawTideFront,drawWake,styles};
})(typeof window!=='undefined'?window:globalThis);
