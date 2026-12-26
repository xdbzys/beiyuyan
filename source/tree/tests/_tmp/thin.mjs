import { buildIndex } from '/workspace/wenyan-recite/src/core.js';
import { words } from '/workspace/wenyan-recite/src/data/wordBank.js';
const idx = buildIndex();
const rows = [];
words.forEach(w=>{
  (w.senses||[]).forEach(s=>{
    const units = idx.senseUnits[s.id] || [];
    if (units.length < 2) rows.push(w.char+'|'+s.id+'|'+s.gloss+'|'+s.modern+'|'+(units[0]?units[0].example.text:'')+'|'+(units[0]?units[0].example.source:''));
  });
});
console.log(rows.join('\n'));
console.log('TOTAL', rows.length);
