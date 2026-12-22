#!/usr/bin/env node
/* Split the exercise into separate roles without shell redirection or output overwrite. */
import {readFileSync,mkdirSync,writeFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,dirname,basename,relative,isAbsolute,sep} from 'node:path';
import {inputs,readBatch,fingerprint,blind,blankLabels,emptyBenchmark} from './engine.mjs';

function load(folder,name){
  const f=join(folder,name), meta=lstatSync(f);
  if(!meta.isFile()||meta.size>5000000)throw new Error('Invalid input '+name);
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(f));
}
async function main(args){
  if(args.length!==2)throw new Error('Use node prepare.mjs INPUT_FOLDER NEW_OUTPUT_FOLDER');
  const src=realpathSync(args[0]),dst=resolve(args[1]);
  const files=Object.fromEntries(inputs.map(n=>[n,load(src,n)]));
  const book=readBatch(files),batch=await fingerprint(files);
  const rows=blankLabels(book,batch);
  const packets={
    reviewer:{'facts.json':JSON.stringify({batch,...blind(book)},null,2)+'\n','labels.csv':rows},
    comparison:{'baseline.csv':emptyBenchmark(book,batch)}
  };
  const out=join(realpathSync(dirname(dst)),basename(dst));
  const rel=relative(src,out);
  if(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw new Error('Keep the review folder outside the input directory.');
  mkdirSync(out,{mode:0o700});
  for(const [role,contents] of Object.entries(packets)){
    const dir=join(out,role);
    mkdirSync(dir,{mode:0o700});
    for(const [n,b] of Object.entries(contents))writeFileSync(join(dir,n),b,{flag:'wx',mode:0o600,encoding:'utf8'});
  }
  console.log(book.cases.length+' cases. Reviewer facts and labels are separate from the comparison sheet. No files were sent.');
}
main(process.argv.slice(2)).catch(err=>{
  const why=err.code==='EEXIST'?'An output path already exists. Use a fresh destination.':err.code?'Check input files, destination parent and access.':err.message;
  console.error('STOP — '+why);process.exitCode=2;
});
