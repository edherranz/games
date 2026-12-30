(function(){
'use strict';
const R=RelayRules, scene=RelayScene, $=id=>document.getElementById(id);
const names=R.LANES, letters=['A','B','C'], cards=Object.keys(R.CARDS);
const key='sg-relay/v1/', dialog=$('modal');
let storageOK=true;
function read(k){try{return JSON.parse(localStorage.getItem(key+k));}catch{storageOK=false;return null;}}
function write(k,v){try{localStorage.setItem(key+k,JSON.stringify(v));}catch{storageOK=false;}}
function restore(){
  try{
    const s=read('run');
    if(!s||!Object.hasOwn(R.COURSES,s.course)||!Number.isSafeInteger(s.seed)||s.seed<0||s.seed>4294967295||
        !Array.isArray(s.commands)||s.commands.length>6)return null;
    if(s.course!=='daily'&&s.seed!==R.COURSES[s.course].seed)return null;
    return s.commands.reduce((state,c)=>{
      if(typeof c.wager!=='boolean')throw Error();
      return R.apply(state,{card:c.card,lane:c.lane,wager:c.wager});
    },R.create(s.course,s.seed));
  }catch{return null;}
}
let state=restore()||R.create(),lane=0,card='fork',busy=false,enabled=read('sound')===true,audio;
const format=n=>n.toLocaleString('en-US');
function recordKey(){return 'best/'+state.course+'/'+state.seed;}
function save(){
  write('run',{course:state.course,seed:state.seed,commands:state.history.map(row=>row.action)});
  if(state.done&&state.signal>0&&state.score>(Number(read(recordKey()))||0))write(recordKey(),state.score);
}
function sound(high){
 if(!enabled)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});
  [0,.1,.19].forEach((t,i)=>{
    const o=audio.createOscillator(),g=audio.createGain(),s=audio.currentTime+t;
    o.frequency.value=(high?[392,494,587]:[349,311,261])[i];o.type='sine';
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.04,s+.012);
    g.gain.exponentialRampToValueAtTime(.0001,s+.13);o.connect(g);g.connect(audio.destination);o.start(s);o.stop(s+.14);
  });
 }catch{/* Audio is optional. */}
}
function button(parent,html,cb){
 const b=document.createElement('button');b.type='button';b.innerHTML=html;b.addEventListener('click',cb);
 $(parent).append(b);return b;
}
const cardButtons=cards.map((id,i)=>button('cards','<i aria-hidden="true">'+['▥','⌁','◌'][i]+'</i><span><b>'+R.CARDS[id].name+'</b><small>'+R.CARDS[id].text+'</small></span><kbd>'+['Q','W','E'][i]+'</kbd>',()=>chooseCard(id)));
const aimButtons=names.map((name,i)=>button('aim',letters[i]+' · '+name,()=>chooseLane(i)));
const targetButtons=names.map((name,i)=>button('targets','<b>'+letters[i]+' / '+name+'</b><small></small>',()=>chooseLane(i)));
const flightButtons=Array.from({length:6},(_,i)=>button('dots','',()=>receipt(i)));
function chooseCard(id){if(!busy&&!state.done&&(id!=='halo'||state.halos)){card=id;render();}}
function chooseLane(i){if(!busy&&!state.done){lane=i;render();}}
function action(){return {card,lane,wager:$('wager').checked};}
function medal(){return state.signal===0?'Signal lost':state.caught===20?'Perfect circuit':state.caught>=18?'Gold circuit':'Circuit complete';}
function show(html,buttonText='Return to deck'){
 $('modalBody').innerHTML=html;$('modalBody').querySelector('h2').id='modalHeading';$('closeModal').textContent=buttonText;
 if(!dialog.open)dialog.showModal();
}
function render(){
 const cfg=R.COURSES[state.course],locked=state.done||busy;
 $('course').value=state.course;$('sceneName').textContent=cfg.name;$('location').textContent=state.course==='daily'?'UTC / '+state.seed:'CIRCUIT / '+String(Object.keys(R.COURSES).indexOf(state.course)+1).padStart(2,'0');
 $('best').textContent=storageOK?(read(recordKey())?'Personal best · '+format(read(recordKey())):'Personal best · unflown'):'Session only · storage unavailable';
 $('round').textContent='FLIGHT '+Math.min(state.round+1,6)+' / 6';
 $('progress').textContent=state.round+' OF 6 LOGGED';
 $('signal').innerHTML='<span class="signalbars" aria-hidden="true">'+Array.from({length:cfg.signal},(_,i)=>'<i class="'+(i<state.signal?'lit':'')+'"></i>').join('')+'</span><em>'+state.signal+'/'+cfg.signal+'</em>';
 $('docked').innerHTML=state.caught+'<em> / 20</em>';$('score').textContent=format(state.score);
 $('decktitle').textContent=state.done?medal():busy?'Flight in motion':'Plan the flight';
 $('hint').textContent=state.done?'Review any logged flight, or fly the same circuit again.':state.round===0&&state.course==='pass'?'Start with Bridge at Aster. Each drone needs one charge at its own relay.':'Check the next arrivals before spending this flight’s power.';
 [0,1].forEach((offset,j)=>{const w=!state.done&&state.waves[state.round+offset];[...document.querySelectorAll('.forecast tbody tr')[j].querySelectorAll('td')].forEach((td,i)=>td.textContent=w?w[i]:'—');});
 cardButtons.forEach((b,i)=>{const id=cards[i];b.disabled=locked||(id==='halo'&&!state.halos);b.setAttribute('aria-pressed',id===card);if(id==='halo')b.querySelector('small').textContent='1 to each · '+state.halos+' left';});
 [...aimButtons,...targetButtons].forEach((b,i)=>{b.disabled=locked||card==='halo';b.setAttribute('aria-pressed',card!=='halo'&&i%3===lane);});
 targetButtons.forEach((b,i)=>{b.querySelector('small').textContent=state.bank[i]+' / 4 stored';});
 flightButtons.forEach((b,i)=>{
   const row=state.history[i];b.disabled=!row||busy;b.className=row?(row.missed?'miss':'clean'):(!state.done&&state.round===i?'now':'');
   const status=row?(row.missed?'−'+row.missed:'✓'):(!state.done&&state.round===i?'NOW':'—');
   b.innerHTML='<b>0'+(i+1)+'</b><span>'+status+'</span>';
   b.setAttribute('aria-label','Flight '+(i+1)+(row?', '+row.caught+' docked, '+row.missed+' missed. View receipt.':', '+status));
 });
 $('wager').disabled=locked||!state.gambit;
 $('wagerLabel').textContent=state.gambit?'Clean +'+120*(6-state.round)+' · drains reserves':'Already used';
 $('launch').disabled=busy;$('launch').textContent=state.done?'Open debrief  →':busy?'Inbound…':'Launch flight  →';
 $('course').disabled=busy;$('restart').disabled=busy;
 if(!state.done){
   const p=R.project(state,action());$('preview').innerHTML='<b>'+p.caught+' / '+state.waves[state.round].reduce((a,b)=>a+b,0)+' will dock</b><span>Next reserves &nbsp; '+p.after.join(' · ')+(p.unused?' &nbsp; / &nbsp; '+p.unused+' overflow':'')+'</span>';
 }else $('preview').textContent='Final score · '+format(state.score);
 $('audio').textContent=enabled?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',enabled);
 scene.refresh(state,card==='halo'?-1:lane);
}
function announce(msg){$('logline').textContent=msg;}
function reset(course,seed){
 state=R.create(course,seed);card='fork';lane=0;$('wager').checked=false;save();render();
 announce('Flight 1 ready. Read the arrivals, choose a pattern, then launch.');
}
function depart(){
 if(busy)return;if(state.done){debrief();return;}
 const next=R.apply(state,action()),row=next.history.at(-1);busy=true;render();sound(!row.missed);
 scene.fly(row,()=>{
   state=next;busy=false;$('wager').checked=false;if(!state.halos&&card==='halo')card='fork';
   save();render();announce('Flight '+row.round+' · '+row.caught+' docked · '+row.missed+' missed · '+(row.points>=0?'+':'')+row.points+' points. Reserves A / B / C: '+row.after.join(' / ')+'.');
   if(state.done)debrief();
 });
}
function receipt(i){
 const r=state.history[i];if(!r)return;
 const cols=['Stored before', 'Arrivals','Ready to dock','Docked','Stored after'];
 const rows=[r.before,r.incoming,r.ready,r.saved,r.after];
 show('<div class="eyebrow">FLIGHT RECORDER / 0'+r.round+'</div><h2>'+R.CARDS[r.action.card].name+(r.action.card==='halo'?'':' at '+names[r.action.lane])+'</h2><p>'+r.caught+' docked, '+r.missed+' missed. '+(r.action.wager?'Gambit called. ':'')+r.unused+' charge overflowed.</p><table class="receipt"><tr><th>Relay</th><th>A</th><th>B</th><th>C</th></tr>'+rows.map((a,j)=>'<tr><th>'+cols[j]+'</th>'+a.map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')+'</table><p>Flight points <b>'+r.points+'</b> · Running score <b>'+format(r.score)+'</b> · Core signal <b>'+r.signal+'</b></p>');
}
function debrief(){
 const missed=state.history.reduce((n,r)=>n+r.missed,0);
 show('<div class="eyebrow">'+R.COURSES[state.course].name.toUpperCase()+' / DEBRIEF</div><h2>'+medal()+'</h2><div class="resultscore">'+format(state.score)+' <small>PTS</small></div><p>'+state.caught+' docked · '+missed+' missed · '+state.signal+' core signal remaining.</p><p>'+(!state.signal?'Try reserving power for the next flight. Look at the first missed arrival in your recorder.':state.caught===20?'Every drone made it home. Try an earlier gambit to raise your score.':'Open a missed flight in the recorder. Compare its arrivals with the reserves you carried into it.')+'</p><button class="launch" id="again">Fly this circuit again →</button>');
 $('again').onclick=()=>{dialog.close();reset(state.course,state.seed);};
}
function briefing(){
 show('<div class="eyebrow">FIELD MANUAL / QUICK START</div><h2>Your first flight</h2><ol class="steps"><li><b>Read the arrivals.</b> The first row shows how many drones are inbound at Aster, Brim and Crown. The second row lets you plan ahead.</li><li><b>Choose a pattern and relay.</b> Stack adds three charges to one relay. Bridge adds two here and one to the next relay, wrapping C to A. Halo adds one everywhere.</li><li><b>Launch when ready.</b> Each drone uses one charge. Each miss costs one core signal. Keep at least one signal through flight six to win.</li></ol><a href="docs/player-guide.html" target="_blank" rel="noopener">Open the illustrated field manual ↗</a>');
}
function requestReset(course,seed){
 if(!state.round||state.done){reset(course,seed);return;}
 $('course').value=state.course;
 show('<div class="eyebrow">CIRCUIT CONTROL</div><h2>Leave this run?</h2><p>Starting again clears the current flight log. Completed high scores stay on this device.</p><button class="launch" id="confirmReset">Start '+R.COURSES[course].name+' →</button>','Keep flying');
 $('confirmReset').onclick=()=>{dialog.close();reset(course,seed);};
}
$('audio').onclick=()=>{enabled=!enabled;write('sound',enabled);sound(true);render();};
$('brief').onclick=briefing;$('launch').onclick=depart;$('wager').onchange=render;
$('course').onchange=e=>requestReset(e.target.value);
$('restart').onclick=()=>requestReset(state.course,state.seed);
document.addEventListener('keydown',e=>{
 if(dialog.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select,input,textarea'))return;
 const k=e.key.toLowerCase();
 if('qwe'.includes(k)&&k.length===1)chooseCard(cards['qwe'.indexOf(k)]);
 else if(/^[123]$/.test(k))chooseLane(+k-1);
 else if(k==='l')depart();else if(k==='?')briefing();
});
render();announce(state.round?'Flight recorder restored. Select a logged flight to inspect it.':'Flight 1 ready. Choose a pattern, aim it, and launch when you’re ready.');
})();
