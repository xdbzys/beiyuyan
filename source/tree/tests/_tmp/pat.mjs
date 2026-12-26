import { syntaxPatterns } from '/workspace/wenyan-recite/src/data/wordBank.js';
syntaxPatterns.forEach(p=>p.examples.forEach((e,i)=>console.log(p.id+'#'+i+'|'+e.text+'|src='+(e.source||'-')+'|tr='+(e.translation||'-'))));
