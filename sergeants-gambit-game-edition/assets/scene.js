/* All positions live on a 900 by 470 illustration plane. DOM relay buttons
   share the same horizontal centers. Only the moving layer is drawn each frame. */
(function(){
'use strict';
const canvas=document.getElementById('art'), ctx=canvas.getContext('2d');
const paper=document.createElement('canvas'), bg=paper.getContext('2d');
const W=900,H=470, centers=[155,450,745], tints=['#9ce0d0','#ffc788','#b6aff5'];
const still=matchMedia('(prefers-reduced-motion: reduce)');
let snapshot=null,selected=0,flight=null,frame=0,backKey='',finished=null;
function path(c,points,fill,stroke){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function line(c,pts,color,width=1){c.lineWidth=width;path(c,pts,null,color);}
function oval(c,x,y,rx,ry,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function rand(seed){let n=seed;return ()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};}
function landscape(course,seed){
 const palette={pass:['#0e2934','#526b67','#f6b17d'],fjord:['#132733','#476875','#aee0dc'],vault:['#171d30','#55536c','#dcb6da'],daily:['#0e2530','#486167','#f0c68a']}[course];
 const r=rand(seed);let sky=bg.createLinearGradient(0,0,0,330);
 sky.addColorStop(0,palette[0]);sky.addColorStop(.75,palette[1]);sky.addColorStop(1,palette[2]);bg.fillStyle=sky;bg.fillRect(0,0,W,H);
 for(let i=0;i<120;i++){const x=r()*W,y=r()*165;oval(bg,x,y, .4+r(),.65,'#d7e7d6');}
 // A striped moon and two astronomical calibration arcs.
 const sx=635,sy=108;let glow=bg.createRadialGradient(sx,sy,3,sx,sy,116);glow.addColorStop(0,palette[2]+'66');glow.addColorStop(1,palette[2]+'00');bg.fillStyle=glow;bg.fillRect(sx-118,sy-118,236,236);
 bg.save();bg.beginPath();bg.arc(sx,sy,36,0,Math.PI*2);bg.clip();
 bg.fillStyle=palette[2];bg.fillRect(sx-40,sy-40,80,80);
 for(let i=0;i<7;i++){bg.fillStyle=palette[1];bg.fillRect(sx-40,sy+3+i*5,80,1+i/4);}
 bg.restore();
 for(const rad of [48,57]){bg.beginPath();bg.arc(sx,sy,rad,-2.6,-.35);bg.strokeStyle='#d0d7bd66';bg.stroke();}
 const shades=['#8b9f98','#647d79','#466664','#304e50','#1d3940','#102a32'];
 for(let k=0;k<6;k++){
  const base=172+29*k, amp=28+9*k, phase=r()*9, step=7, pts=[];
  for(let x=-step;x<=W+step;x+=step){
   const f=x/W,shape=Math.abs(Math.sin(f*(6+k*.48)+phase))*.55+Math.abs(Math.sin(f*13+phase*2))*.32+Math.abs(Math.sin(f*24-phase))*.13;
   pts.push([x,base-amp*shape+r()*6+35*Math.sin(f*5+k)]);
  }
  path(bg,[...pts,[W,H],[0,H]],shades[k]);
  line(bg,pts,'#b1c2ac40',1.3);
  for(let i=0;i<pts.length-2;i+=2){
   const [x,y]=pts[i], slope=pts[i+2][1]-y, depth=7+r()*(16+k*4);
   if(slope<1) path(bg,[[x,y+1],[x+14,y+slope+1],[x+12+depth*.65,y+depth]],'#c1ccac16');
   else line(bg,[[x,y+2],[x+4,y+depth*.45],[x+depth*.63,y+depth]],'#0a25301f');
  }
 }
 function pine(x,y,h){
  bg.fillStyle='#0f282d';bg.fillRect(x-.9,y-h,1.8,h);
  for(let i=0;i<3;i++){const w=h*(.09+i*.043),a=y-h+i*h*.18;path(bg,[[x,a],[x+w,a+h*.44],[x-w,a+h*.44]],'#102b30');}
 }
 for(let i=0;i<105;i++){const x=r()*W,y=302+24*Math.sin(x*.013)+r()*34;pine(x,y,6+r()*24);}
 const ground=bg.createLinearGradient(0,300,0,H);ground.addColorStop(0,'#213b40');ground.addColorStop(1,'#0a1b25');
 const floor=[];for(let x=0;x<=W;x+=10)floor.push([x,351+12*Math.sin(x*.008)+4*Math.sin(x*.063)]);
 path(bg,[...floor,[W,H],[0,H]],ground);
 for(let i=0;i<9;i++){const pts=[];for(let x=0;x<=W;x+=6)pts.push([x,355+i*11+11*Math.sin(x*.008+i*.21)+2*Math.sin(x*.052+i)]);line(bg,pts,'#98c8b51c');}
 for(let i=0;i<3;i++)tower(bg,centers[i],350,tints[i]);
 for(let i=0;i<11;i++){const x=64+i*4.5,y=365+Math.sin(i*2)*1.8;oval(bg,x,y-3,1.8,1.8,i?'#b7ccc0':'#ffc486');bg.fillStyle=i?'#749399':'#d99c63';bg.fillRect(x-1.4,y,2.8,5);}
 for(let i=0;i<9500;i++){const x=r()*W,y=r()*H;bg.fillStyle=r()>.56?'#f9f2ca0b':'#05131812';bg.fillRect(x,y,1,1);}
}
function tower(c,x,y,color){
 oval(c,x+8,y+6,60,11,'#081d24aa');
 path(c,[[x-48,y],[x,y-12],[x+48,y],[x,y+12]],'#678581');
 path(c,[[x-48,y],[x,y+12],[x,y+18],[x-48,y+5]],'#2a4750');
 path(c,[[x,y+12],[x+48,y],[x+48,y+5],[x,y+18]],'#132d38');
 path(c,[[x-18,y],[x-12,y-51],[x-5,y-66],[x+8,y-66],[x+17,y]],'#2c494f', '#8aaba2');
 path(c,[[x-2,y],[x+1,y-63],[x+8,y-66],[x+17,y]],'#172e3b');
 for(let i=0;i<3;i++)line(c,[[x-10,y-16-i*11],[x+8,y-18-i*11]],color,2);
 line(c,[[x-18,y-2],[x-27,y+1],[x-11,y-47]],'#6e938c',2);
 path(c,[[x-26,y-59],[x-14,y-67],[x+15,y-68],[x+25,y-61],[x+10,y-53],[x-13,y-52]],'#1d3942',color);
 line(c,[[x,y-60],[x,y-86]],color,2);
 oval(c,x,y-82,5,3,color);
}
function drone(c,x,y,color,s){
 c.save();c.translate(x,y);c.scale(s,s);
 line(c,[[-11,-3],[0,1],[11,-3]],'#061820',3);
 line(c,[[-8,3],[0,0],[8,3]],'#18303a',2);
 for(const [dx,dy] of [[-11,-3],[11,-3],[-8,3],[8,3]]){oval(c,dx,dy,5.8,1.3,'#d4e5de');}
 path(c,[[-5,-1],[0,-4],[5,-1],[2,4],[-3,4]],'#203c45','#acc7c4');
 oval(c,0,2,2.5,1.3,color);c.restore();
}
function draw(now){
 if(!snapshot||!ctx)return;
 const ratio=Math.min(devicePixelRatio||1,2), box=canvas.getBoundingClientRect();
 const w=Math.max(1,Math.round(box.width*ratio)),h=Math.max(1,Math.round(box.height*ratio));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.setTransform(w/W,0,0,h/H,0,0);ctx.drawImage(paper,0,0,W,H);
 const time=still.matches?0:now/1000;
 const wave=flight?flight.row.incoming:snapshot.waves[snapshot.round]||[0,0,0];
 const progress=flight?Math.min(1,(now-flight.start)/1050):0;
 centers.forEach((x,i)=>{
   ctx.lineWidth=1;ctx.setLineDash([3,7]);
   line(ctx,[[x,181],[x,266]],'#cbd9cd66');ctx.setLineDash([]);
   const glow=ctx.createRadialGradient(x,268,2,x,268,30);
   glow.addColorStop(0,tints[i]+'88');glow.addColorStop(1,tints[i]+'00');ctx.fillStyle=glow;ctx.fillRect(x-32,236,64,64);
   for(let n=0;n<wave[i];n++){
     const offset=(n-(wave[i]-1)/2)*27;
     const startY=181+Math.sin(time*1.7+i+n)*3+(n%2)*9;
     const saved=!flight || n<flight.row.saved[i];
     let px=x+offset,py=startY;
     if(flight){const t=progress*progress;px+=saved?-offset*t:(i===2?-1:1)*140*t;py+=(saved?268-startY:-140)*t;}
     ctx.globalAlpha=flight?1-Math.max(0,(progress-.78)/.22):1;
     drone(ctx,px,py,tints[i],1.05);
     ctx.globalAlpha=1;
   }
   if((i===selected || selected===-1) && !snapshot.done){ctx.beginPath();ctx.ellipse(x,354,53,12,0,0,Math.PI*2);ctx.strokeStyle=tints[i];ctx.stroke();}
 });
}
function loop(now){
 frame=0;draw(now);
 if(flight && (still.matches || now-flight.start>=1050)){flight=null;const f=finished;finished=null;f?.();}
 if(!document.hidden && ((!still.matches && !snapshot?.done)||flight))startFrame();
}
function startFrame(){if(!frame)frame=requestAnimationFrame(loop);}
function refresh(state,lane){
 snapshot=state;selected=lane;
 if(!ctx)return;
 const key=state.course+'/'+state.seed;
 if(backKey!==key){paper.width=W;paper.height=H;landscape(state.course,state.seed);backKey=key;}
 draw(performance.now());startFrame();
}
function fly(row,done){
 flight={row,start:performance.now()};finished=done;
 if(!ctx || still.matches){flight=null;finished=null;done();}else startFrame();
}
function settle(){if(flight){flight=null;const f=finished;finished=null;f?.();}}
window.addEventListener('resize',()=>draw(performance.now()));
document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();else startFrame();});
still.addEventListener('change',()=>{settle();startFrame();});
window.RelayScene={refresh,fly,settle};
})();
