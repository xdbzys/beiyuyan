import { buildIndex } from '/workspace/wenyan-recite/src/core.js';
const idx = buildIndex();
const dist = {}; const thin = [];
idx.allSenses.forEach(s=>{
  const n = idx.senseUnits[s.id] ? idx.senseUnits[s.id].length : 0;
  dist[n]=(dist[n]||0)+1;
  if (n<2) thin.push(s.wordChar+' '+s.id+' '+s.gloss.slice(0,20));
});
console.log('义项总数', idx.allSenses.length, '例句', idx.allUnits.length, '分布', JSON.stringify(dist));
console.log('仍只有1条例句', thin.length);
const byWord = {};
thin.forEach(x=>{const c=x.split(' ')[0]; byWord[c]=(byWord[c]||0)+1;});
console.log(Object.entries(byWord).map(([c,n])=>c+n).join(' '));
