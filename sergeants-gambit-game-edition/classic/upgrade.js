/* Each edit has a single expected anchor. Reject incompatible source atomically. */
(function(root){
'use strict';
const guide='<dialog id="sgPocket" style="max-width:min(510px,92vw);max-height:80vh;overflow:auto;background:#11232b;color:#eaf2e8;border:1px solid #70938c;border-radius:12px;padding:24px"><small style="color:#9ee6c8">SWARM SIEGE / PLAYER GUIDE</small><h2 style="margin:8px 0">Your first battle</h2><ol style="padding-left:20px;line-height:1.55"><li><b>Start small.</b> Select Quick battle for one round using the current plan. Deploy runs the count shown beneath it.</li><li><b>Watch the score.</b> The left pips are the squad, gold is the sergeant, and the right bar is the swarm. Use Pause to inspect the board. Use + or − to change the pace.</li><li><b>Pick a view.</b> With 3D available, keys 1–4 select Auto, Orbit, Follow or Top. Without 3D, the enlarged map shows the same round.</li><li><b>Read the result.</b> Skip finishes the round. Stop returns only completed rounds. From the report, Watch first replay repeats the action without adding a result.</li><li><b>Try again.</b> Edit plan returns to setup. The same seed in Sim repeats the scenario. Share setup exports your settings.</li></ol><button type="button" id="sgCloseGuide" class="btn primary">Back to command</button></dialog>';
const clockDialog = `<dialog id="sgClock" class="sgClock">
  <span class="label">Swarm Siege / Clock challenge</span>
  <h2>Call the finish</h2>
  <p>Guess the length of a fresh round in game seconds. Pause and playback speed do not affect the clock.</p>
  <label for="sgSeconds">Your prediction in seconds</label>
  <input id="sgSeconds" type="number" min="0" max="999" step="1" value="45" required>
  <p>Earn 100 points for the nearest second. Each second off costs 2 points, down to zero.</p>
  <button type="button" class="btn primary" id="sgStartClock">Start challenge</button>
  <button type="button" class="btn" id="sgCancelClock">Cancel</button>
</dialog>`;
function bindClock(get, settings, deployRun) {
  const popup = get('sgClock'), seconds = get('sgSeconds');
  get('sgClockButton').onclick = () => popup.showModal();
  get('sgCancelClock').onclick = () => popup.close();
  get('sgStartClock').onclick = () => {
    if (!seconds.reportValidity()) return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
    popup.close();
    deployRun({...settings(), seed, battles:1, watchMode:'all'}, {clockGuess:seconds.valueAsNumber});
  };
}
function clockResult(run) {
  if (!Number.isInteger(run.clockGuess)) return '';
  const elapsed = Math.round(run.results[0].duration);
  const difference = Math.abs(elapsed - run.clockGuess);
  const points = Math.max(0, 100 - 2 * difference);
  return `<div class="sgVerdict"><span class="label">Clock challenge</span>
    <h3>${points} / 100 points</h3><p>You called ${run.clockGuess}s. The round took ${elapsed}s.
    ${difference ? difference + 's from the finish.' : 'Right on the second!'}</p></div>`;
}
function upgrade(source,three){
 function edit(old,replacement){
   const i=source.indexOf(old);
   if(i<0||source.indexOf(old,i+old.length)>=0)throw Error('This Classic version has a different interface. Use the reviewed source linked below.');
   source=source.slice(0,i)+replacement+source.slice(i+old.length);
 }
 if(source.includes('id="sgQuick"'))throw Error('This file already contains the Classic+ update. Open it directly.');
 if(!source.includes('<script id="sg-sim">')||!three.startsWith('/**'))throw Error('Select the original Sergeant’s Gambit HTML.');
 edit('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script>'+three.replace(/<\/script/gi,'<\\/script')+'</script>');
 source=source.replace(/<link [^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g,'');
 edit('<div class="plan-foot">','<div class="plan-foot"><div class="sgQuickRow"><button class="btn primary" id="sgQuick">Quick battle · 1 round</button><button class="btn" id="sgHelp">How to play</button></div>');
 edit('<div class="toast" id="toast"',guide+clockDialog+'<div class="toast" id="toast"');
 edit('</style>','\n.sgQuickRow{display:flex;gap:6px;margin-bottom:7px}.sgQuickRow>*{flex:1}.sgMapOnly[data-state="battle"] #minimap{display:block;width:min(75vw,62vh);height:min(75vw,62vh);left:50%;top:49%;right:auto;bottom:auto;transform:translate(-50%,-50%);border:2px solid #758f92;box-shadow:0 12px 80px #0008}.sgMapOnly #cCam{display:none}.sgMapOnly .scen{max-width:94%}@media(max-width:680px){.sgMapOnly[data-state="battle"] #minimap{width:min(76vw,48vh);height:min(76vw,48vh)}}\n</style>');
 edit('<button id="btnShare">Share setup</button>','<button id="sgClockButton">Clock challenge</button> <button id="btnShare">Share setup</button>');
 edit('forceTurbo: !rend ||','clockGuess: extra && extra.clockGuess, forceTurbo: !R ||');
 edit('<div class="aar-head">\n        <div>\n          <span class="label">After-action report','${('+clockResult.toString()+')(r)}<div class="aar-head">\n        <div>\n          <span class="label">After-action report');
 edit('</style>','\n.sgClock,.sgVerdict{background:#122630;color:#edf5ed;border:1px solid #67847d;border-radius:10px;padding:20px}.sgClock{max-width:min(440px,92vw)}.sgClock label,.sgClock input{display:block}.sgClock input{padding:6px 10px;margin-top:6px;background:#09191e;width:8em}.sgClock::backdrop,#sgPocket::backdrop{background:#031017aa}.sgVerdict h3{margin:6px 0;color:#a7ebcd}.sgVerdict p{margin:0}.sgQuickRow button{min-width:0}.panel-head p{max-width:100%}@media(max-width:899px){.panel{overflow-y:auto}.panel.collapsed{height:min(265px,66vh)}.panel-head,.panel-foot,.tabs{flex-shrink:0}.panel-body{min-height:66px}}\n</style>');
 const bind='renderPresets(); renderTabs(); renderBody(); bindPanel(); bindControls();';
 edit(bind,bind+"\n    ("+bindClock.toString()+")($, norm, deploy);\n    $('sgQuick').onclick = () => deploy({...norm(), battles:1, watchMode:'all'});\n    $('sgHelp').onclick = () => $('sgPocket').showModal();\n    $('sgCloseGuide').onclick = () => $('sgPocket').close();");
 edit("if (!rend || run.forceTurbo) return false;","if (!R || run.forceTurbo) return false;");
 edit('if (rend) { rend.loadBattle(pb.s); buildMinimap(pb.s); }','if (rend) rend.loadBattle(pb.s);\n    buildMinimap(pb.s);');
 edit("toast('3D graphics are unavailable here, so battles run as simulations only.');","document.body.classList.add('sgMapOnly');\n      toast('Map view enabled. Watch and replay your rounds here.');");
 edit("${rend ? `<button class=\"replay\" data-rep=", "${R ? `<button class=\"replay\" data-rep=");
 edit('<button class="btn" id="dEdit">Edit plan</button>','<button class="btn" id="sgFirstReplay">Watch first replay</button> <button class="btn" id="dEdit">Edit plan</button>');
 const bindEdit="$('dEdit').addEventListener('click',";
 edit(bindEdit,"$('sgFirstReplay').onclick = () => replay(lastRun.results[0].index);\n    "+bindEdit);
 return source;
}
if(typeof module==='object'&&module.exports)module.exports=upgrade;else root.upgradeClassic=upgrade;
})(globalThis);
