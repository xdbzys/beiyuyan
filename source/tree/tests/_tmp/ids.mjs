import { words } from '/workspace/wenyan-recite/src/data/wordBank.js';
console.log(words.map(w=>w.id+':'+w.char+'/'+w.pos).join('  '));
