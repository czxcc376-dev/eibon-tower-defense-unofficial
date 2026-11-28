/* Scene-bound atmosphere. No terrain, damage or deployment state is changed here. */
(function(root){
  'use strict';
  const TAU=Math.PI*2;
  const rand=n=>{const x=Math.sin(n*127.1+37.9)*43758.5453;return x-Math.floor(x);};
  const ellipse=(c,x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),a,0,TAU);};
  function mist(c,x,y,w,h,color,alpha){
    c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.45,color+'70');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function sheet(c,x,y,s,angle,seal){
    c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#e5ddd1';c.strokeStyle='#706779';c.lineWidth=.8;
    c.beginPath();c.moveTo(-s*.5,-s*.65);c.quadraticCurveTo(0,-s*.8,s*.5,-s*.55);c.lineTo(s*.42,s*.68);c.quadraticCurveTo(0,s*.55,-s*.55,s*.7);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#7d7186';for(let i=0;i<3;i++){c.beginPath();c.moveTo(-s*.3,-s*.3+i*s*.19);c.lineTo(s*.27,-s*.3+i*s*.19);c.stroke();}
    if(seal){c.fillStyle='#a35774';ellipse(c,s*.16,s*.38,s*.12,s*.12);c.fill();}c.restore();
  }
  function feather(c,x,y,s,a){
    c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#e1eef0';c.strokeStyle='#96b5c5';c.lineWidth=.8;
    c.beginPath();c.moveTo(0,s);c.bezierCurveTo(-s*.6,s*.1,-s*.3,-s*.7,0,-s);c.bezierCurveTo(s*.6,-s*.4,s*.4,s*.5,0,s);c.fill();
    c.beginPath();c.moveTo(0,s*1.15);c.lineTo(0,-s*.8);for(let i=0;i<4;i++){c.moveTo(0,-s*.5+i*s*.35);c.lineTo(s*.25,-s*.7+i*s*.35);}c.stroke();c.restore();
  }
  function chain(c,points,s){
    c.save();c.lineWidth=1.8*s;
    for(let i=0;i<points.length;i++){const a=points[i],b=points[Math.min(i+1,points.length-1)],angle=Math.atan2(b.y-a.y,b.x-a.x);c.save();c.translate(a.x,a.y);c.rotate(angle);c.strokeStyle='#252637b8';ellipse(c,0,2*s,8*s,(i%2?3:4.5)*s);c.stroke();c.strokeStyle=i%2?'#929aaa':'#c4cbd5';ellipse(c,0,0,8*s,(i%2?2.6:4.2)*s);c.stroke();c.restore();}c.restore();
  }
  function draw(c,g,p,{W,H,reducedMotion=false},kind,weight=1,response=0){
    if(kind==='whale')return; // Water's crests follow the actual shoreline in fillSea.
    const t=reducedMotion?0:g.time||0,s=p.background.w/1672,at=(x,y)=>p.point(x,y),top=at(5.5,0).y,bottom=at(5.5,5).y;
    c.save();c.globalAlpha=weight;
    // Let the embellishments touch the kerb, but never enter the playable cells.
    c.beginPath();c.rect(0,0,W,H);const inside=p.corners(.035,10.965,.035,4.965);inside.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();c.clip('evenodd');
    if(kind==='rider'){
      for(let i=0;i<36;i++){
        const side=i>23,cluster=i%3,base=side?[.7,2.3,4.25][cluster]:[1,5.7,9.5][cluster],q=side?at(11.23+rand(i*5)*.14,base+(rand(i*11)-.5)*.85):at(base+(rand(i*11)-.5)*1.8,-.14-rand(i)*.04),size=(9+rand(i*7)*22)*s,lean=Math.sin(t*2.4+i)*size*.24,h=size*(.8+Math.sin(t*3.2+i*1.8)*.22);
        mist(c,q.x,q.y-size*.2,size*1.6,size,'#f0a052',.18);
        const flame=c.createLinearGradient(0,q.y-h*1.5,0,q.y);flame.addColorStop(0,'#ee6c3420');flame.addColorStop(.35,'#eb753b8c');flame.addColorStop(1,'#f4a44ba0');c.fillStyle=flame;c.beginPath();c.moveTo(q.x-size*.48,q.y);c.bezierCurveTo(q.x-size*.55,q.y-h*.5,q.x+lean,q.y-h*.55,q.x+lean*.7,q.y-h*1.5);c.bezierCurveTo(q.x+size*.6,q.y-h*.65,q.x+size*.35,q.y-h*.2,q.x+size*.46,q.y);c.closePath();c.fill();
        c.fillStyle='#ffce8297';c.beginPath();c.moveTo(q.x-size*.22,q.y);c.quadraticCurveTo(q.x+lean,q.y-h*.7,q.x+size*.15,q.y-h*.8);c.quadraticCurveTo(q.x+size*.35,q.y-h*.3,q.x+size*.25,q.y);c.fill();
      }
    }else if(kind==='morpheus'){
      for(let j=0;j<5;j++){const q=at(11.25,.65+j*.9);mist(c,q.x+12*s,q.y,65*s,35*s,'#a88bd1',.22+response*.08);c.strokeStyle='#42334ed0';c.lineWidth=(5-j*.65)*s;c.beginPath();c.moveTo(q.x+45*s,q.y+28*s);c.bezierCurveTo(q.x-15*s,q.y+9*s,q.x+35*s,q.y-20*s,q.x+Math.sin(t*.6+j)*5*s,q.y-48*s);c.stroke();c.strokeStyle='#bd9ddd80';c.lineWidth=1.2*s;c.stroke();
        for(let k=0;k<3;k++){c.fillStyle='#b69cc9a0';ellipse(c,q.x+(11+k*8)*s,q.y-k*14*s,8*s,2.6*s,-.65);c.fill();}}
    }else if(kind==='blackBook'){
      const points=[];for(let i=0;i<49;i++){const u=i/48,q=at(1+u*9,-.25);points.push({x:q.x,y:q.y+Math.sin(u*Math.PI)*18*s+Math.sin(t*.7+u*4)*2*s});}chain(c,points,s);
      const hanging=[];for(let i=0;i<19;i++){const q=at(11.3,.5+i*.21);hanging.push({x:q.x+Math.sin(t*.65+i*.1)*5*s,y:q.y});}chain(c,hanging,s*.85);
      for(let j=0;j<5;j++){const q=at(11.45,.5+((j*.89+t*.05)%4.2));c.save();c.globalAlpha*=.65;sheet(c,q.x+Math.sin(t+j)*9*s,q.y,16*s,Math.sin(t*.6+j)*.3,true);c.restore();}
    }else if(kind==='bird'){
      c.strokeStyle='#dceff28c';c.lineWidth=1.8*s;
      for(let j=0;j<4;j++){const x=at(1+j*2.8,-.18).x,y=top-(14+j%2*13)*s,drift=Math.sin(t*.8+j)*25*s;c.beginPath();c.moveTo(x-70*s+drift,y);c.bezierCurveTo(x,y-15*s,x+65*s,y+10*s,x+130*s+drift,y-12*s);c.stroke();}
      for(let i=0;i<8;i++){const u=(i*.137+t*.025)%1,q=i%3===0?at(1+u*9,-.32):at(11.3,.2+u*4.7);c.save();c.globalAlpha*=.6+Math.sin(u*Math.PI)*.25;feather(c,q.x+Math.sin(t*.6+i)*12*s,q.y,9*s,Math.sin(t*.7+i)*.7);c.restore();}
    }else if(kind==='butterfly'){
      for(let i=0;i<12;i++){const u=(i*.079+t*.018)%1,q=i%3===0?at(.7+u*9.7,-.2):at(11.24,.1+u*4.8),x=q.x+Math.sin(t*.8+i*2)*11*s,y=q.y+Math.cos(t*.7+i)*7*s,w=(4+rand(i)*4)*s*(.3+.7*Math.abs(Math.sin(t*3+i)));
        mist(c,x,y,13*s,10*s,'#bdabe5',.22);c.fillStyle=i%2?'#d5bbefd9':'#a2dce0c0';ellipse(c,x-w*.6,y,w,4*s,-.45);c.fill();ellipse(c,x+w*.6,y,w,4*s,.45);c.fill();c.fillStyle='#f5eadb';ellipse(c,x,y,1*s,3*s);c.fill();}
    }else if(kind==='serenetti'){
      for(let i=0;i<20;i++){const u=(i*.051+t*.033)%1,q=i%3===0?at(.5+u*10,-.22):at(11.32,u*5),x=q.x+Math.sin(t*.6+i)*15*s,y=q.y+Math.sin(t+i)*4*s;c.save();c.translate(x,y);c.rotate(t*.7+i);c.fillStyle=i%3?'#d58baaba':'#f1b8c8d0';c.beginPath();c.moveTo(-5*s,0);c.bezierCurveTo(-4*s,-6*s,5*s,-4*s,7*s,0);c.quadraticCurveTo(0,5*s,-5*s,0);c.fill();c.restore();}
      for(let i=0;i<3;i++){const q=at(11.3,1+i*1.6);mist(c,q.x,q.y,30*s,65*s,'#bd759e',.2);}
    }else if(kind==='musicKing'){
      for(let i=0;i<44;i++){const q=at(.3+i*.245,-.08),h=(5+Math.pow(.5+.5*Math.sin(t*2.8+i*.6),2)*20)*s;c.fillStyle=i%4?'#bca9e894':'#e8d6f3b0';c.fillRect(q.x,q.y-h,2*s,h);}
      for(let j=0;j<3;j++){c.strokeStyle=['#b99cde80','#d4c2f6a0','#718cd060'][j];c.lineWidth=(1.4+j*.4)*s;c.beginPath();for(let i=0;i<=35;i++){const q=at(11.16+j*.13,i/7);q.x+=Math.sin(t*1.8+i*.3+j)*7*s;i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);}c.stroke();}
    }else if(kind==='arachne'){
      for(const [row,dir]of [[-.12,1],[5.1,-1]]){const q=at(11.35,row),r=95*s;c.strokeStyle='#f0d9e087';c.lineWidth=.9*s;
        for(let j=0;j<6;j++){const a=Math.PI*.55+j*.17;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*dir);c.stroke();}
        for(let j=1;j<5;j++){c.beginPath();for(let k=0;k<=20;k++){const a=Math.PI*.55+k*.85/20,rr=r*j/4+Math.sin(k*.8)*2*s,x=q.x+Math.cos(a)*rr,y=q.y+Math.sin(a)*rr*dir;k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
      }
      for(let j=0;j<4;j++){const q=at(11.2+j*.08,.3+j),end=q.y+45*s;c.strokeStyle='#e4c2d060';c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(q.x+Math.sin(t*.6+j)*5*s,end,q.x+3*s,end+25*s);c.stroke();c.fillStyle='#ffe8edba';ellipse(c,q.x+2*s,q.y+(t*9+j*13)%70*s,1.7*s,3*s);c.fill();}
    }else if(kind==='mammon'){
      for(let i=0;i<12;i++){const u=(i*.087+t*.012)%1,q=i%3===0?at(.5+u*10,-.17):at(11.3,.2+u*4.6),w=(.2+.8*Math.abs(Math.cos(t*1.5+i)))*7*s;c.fillStyle='#c79c55c9';c.strokeStyle='#f6dda4';c.lineWidth=1.1*s;ellipse(c,q.x,q.y,w,8*s,.1);c.fill();c.stroke();if(w>4*s){c.strokeStyle='#84623d';c.beginPath();c.moveTo(q.x,q.y-4*s);c.lineTo(q.x,q.y+4*s);c.stroke();}mist(c,q.x,q.y,13*s,12*s,'#efd8a2',.16);}
    }else if(kind==='debtCollector'){
      for(let i=0;i<9;i++){const u=(i*.113+t*.017)%1,q=i%3===0?at(.5+u*10,-.2):at(11.35,.2+u*4.6);c.save();c.globalAlpha*=.72;sheet(c,q.x+Math.sin(t*.6+i)*6*s,q.y,(14+i%3*3)*s,Math.sin(t*.8+i)*.25,true);c.restore();}
      c.strokeStyle='#bd91b568';c.lineWidth=1.1*s;c.beginPath();for(let i=0;i<=35;i++){const q=at(11.22,i/7),x=q.x+Math.sin(i*.7+t*.7)*6*s;i?c.lineTo(x,q.y):c.moveTo(x,q.y);}c.stroke();
    }else if(kind==='boss'){
      for(let i=0;i<10;i++){const u=(i*.107+t*.043)%1,q=at(11.35,5-u*4.7);mist(c,q.x+Math.sin(t*.4+i)*10*s,q.y,24*s,14*s,'#a6d4cd',Math.sin(u*Math.PI)*.2);c.strokeStyle='#d3eeea7a';c.lineWidth=1*s;ellipse(c,q.x+Math.sin(i)*16*s,q.y,2+s*(1-u)*3,2+s*(1-u)*3);c.stroke();}
      for(let i=0;i<3;i++){const q=at(11.5,4.4-i*.35);mist(c,q.x,q.y,35*s,14*s,'#d9e4d6',.17);}
    }else if(kind==='parcelKing'){
      c.strokeStyle='#e7c19b91';c.lineWidth=2*s;
      for(let i=0;i<12;i++){const q=at(11.25,(i*.43+t*.26)%5);c.beginPath();c.moveTo(q.x-5*s,q.y-5*s);c.lineTo(q.x,q.y);c.lineTo(q.x+5*s,q.y-5*s);c.stroke();}
      for(let i=0;i<3;i++){const q=at(2+i*3.3,-.24);c.save();c.translate(q.x+Math.sin(t+i)*6*s,q.y);c.rotate(-.08);c.fillStyle='#ba9273b0';c.strokeStyle='#f1d3a5';c.lineWidth=1*s;c.fillRect(-10*s,-8*s,20*s,15*s);c.strokeRect(-10*s,-8*s,20*s,15*s);c.fillStyle='#ebc797';c.fillRect(-1.5*s,-8*s,3*s,15*s);c.restore();}
    }else if(kind==='foreman'){
      for(let i=0;i<8;i++){const u=(i*.139+t*.055)%1,q=at(11.25,4.9-i*.52);mist(c,q.x+u*30*s,q.y-u*16*s,(15+u*35)*s,(7+u*12)*s,'#b6b3ab',Math.sin(u*Math.PI)*.28);}
      for(let i=0;i<16;i++){const q=at(11.16+rand(i*3)*.4,rand(i*13)*4.8),u=(t*.3+rand(i))%1;c.fillStyle=i%2?'#b2b3b3b0':'#e0d7c08a';c.save();c.translate(q.x,q.y-u*9*s);c.rotate(i);c.fillRect(-2*s,-1*s,(2+rand(i)*3)*s,2*s);c.restore();}
    }
    c.restore();
  }
  root.EibonBossEdgeFX={draw};
})(typeof window!=='undefined'?window:globalThis);
