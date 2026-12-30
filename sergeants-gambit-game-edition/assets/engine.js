/* Signal Relay rules. A run is determined by a course, a seed and six commands. */
(function (root) {
  'use strict';
  const LANES = ['Aster', 'Brim', 'Crown'];
  const COURSES = {
    pass: {name:'Beacon Pass', seed:1107, signal:5, halos:2, subtitle:'Training circuit'},
    fjord: {name:'Glass Fjord', seed:2408, signal:4, halos:2, subtitle:'Standard circuit'},
    vault: {name:'Night Vault', seed:7093, signal:3, halos:1, subtitle:'Expert circuit'},
    daily: {name:'Daily Circuit', signal:4, halos:2, subtitle:'UTC challenge'}
  };
  const CARDS = {
    beam:{name:'Stack', text:'3 to one relay', shape:[3,0,0]},
    fork:{name:'Bridge', text:'2 here, 1 to the next', shape:[2,1,0]},
    halo:{name:'Halo', text:'1 to every relay', shape:[1,1,1]}
  };
  // The integer mixer in the original game's seeded generator.
  function random(seed) {
    let a=seed>>>0;
    return () => {
      a=(a+0x6D2B79F5)>>>0;
      let t=Math.imul(a^(a>>>15),a|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function dailySeed(date = new Date()) {
    return Number(date.toISOString().slice(0,10).replace(/-/g,''));
  }
  function schedule(course,seed) {
    if(course==='pass') return [[2,1,0],[0,1,2],[1,2,0],[1,0,2],[0,3,1],[3,0,1]];
    const rng=random(seed);
    return [3,3,3,3,4,4].map(count=>{
      const row=[0,0,0];
      for(let i=0;i<count;i++) row[Math.floor(rng()*3)]++;
      return row;
    });
  }
  function create(course='pass', seed=COURSES[course].seed ?? dailySeed()) {
    const cfg=COURSES[course];
    return {course,seed,waves:schedule(course,seed),round:0,bank:[1,1,1],
      signal:cfg.signal,halos:cfg.halos,gambit:true,caught:0,streak:0,
      score:0,done:false,history:[]};
  }
  function project(state, action) {
    const {card, lane, wager}=action;
    if(state.done || !Object.hasOwn(CARDS,card) || !Number.isInteger(lane) || lane<0 || lane>2 ||
        (card==='halo' && !state.halos) || (wager && !state.gambit)) throw Error('Unavailable command');
    const load=state.bank.map((n,i)=>n+CARDS[card].shape[(i-lane+3)%3]);
    const ready=load.map(n=>Math.min(4,n));
    const incoming=state.waves[state.round];
    const saved=incoming.map((n,i)=>Math.min(n,ready[i]));
    const caught=saved.reduce((a,b)=>a+b,0);
    const missed=incoming.reduce((a,b)=>a+b,0)-caught;
    const streak=missed?0:state.streak+1;
    return {ready,saved,caught,missed,streak,unused:load.reduce((n,x)=>n+Math.max(0,x-4),0),
      after:ready.map((n,i)=>wager?0:n-saved[i]),points:100*caught+25*streak+(wager?(missed?-100:120*(6-state.round)):0)};
  }
  function apply(state,action) {
    const p=project(state,action);
    const signal=Math.max(0,state.signal-p.missed);
    const row={round:state.round+1,incoming:[...state.waves[state.round]],before:[...state.bank],
      action:{...action},...p,score:state.score+p.points,signal};
    return {...state,round:state.round+1,bank:p.after,signal,halos:state.halos-(action.card==='halo'?1:0),
      gambit:state.gambit&&!action.wager,caught:state.caught+p.caught,streak:p.streak,score:row.score,
      done:signal===0 || state.round===5,history:[...state.history,row]};
  }
  const api={LANES,COURSES,CARDS,dailySeed,create,project,apply};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.RelayRules=api;
})(globalThis);
