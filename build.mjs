import {readFileSync} from 'node:fs';
import {inputs,readBatch,review} from './engine.mjs';
const source=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const files=Object.fromEntries(inputs.map(n=>[n,source('example/'+n)]));
const result=review(readBatch(files)).rows.find(r=>r.case_id==='Q-101');
if(result.comparison?.current_premium_minor!==26100 || result.comparison.monthly_minor!==15900)
  throw new Error('Update the accessible still alongside the worked price example.');
const data=JSON.stringify(files).replaceAll('<','\\u003c');
const view=source('ui/page.html').replace('__CSS__',()=>source('ui/layout.css'))
  .replace('__DATA__',()=>data)
  .replace('__ENGINE__',()=>source('engine.mjs').split('export function blankLabels')[0])
  .replace('__APP__',()=>source('ui/app.mjs'));
process.stdout.write(view);
