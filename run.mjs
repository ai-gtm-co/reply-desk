#!/usr/bin/env node
import { openSync, readFileSync, fstatSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inputs, readBatch, fingerprint, review, blind, blankLabels, emptyBenchmark, queueCSV, fieldCSV, score } from './engine.mjs';

import { report } from './report.mjs';
import { resolve } from 'node:path';
import { diagnose } from './campaign.mjs';

const help = `Reply desk · offline review, no CRM or messaging connection

  node run.mjs demo                        Work the synthetic queue
  node run.mjs review FOLDER [UTC]         Show the current or earlier desk
  node run.mjs report FOLDER               Produce a standalone HTML campaign report
  node run.mjs campaign FOLDER             Reconcile replies with mature deliveries
  node run.mjs fields FOLDER [UTC]         Compare each property with its evidence in CSV
  node run.mjs queue FOLDER [UTC]          Produce review-only CSV
  node run.mjs blind FOLDER                Show facts with decisions withheld
  node run.mjs labels FOLDER               Print an empty label sheet bound to this input
  node run.mjs baseline FOLDER             Print the baseline template
  node run.mjs score FOLDER                Compare labels.csv and baseline.csv at the final cut

Use example as FOLDER for the supplied case. File inputs stay local. Output goes to stdout.
Times are UTC with seconds, for example 2026-12-15T09:15:00Z.`;

function load(folder, name) {
  let fd;
  try {
    fd=openSync(join(folder,name),'r');
    const meta=fstatSync(fd);
    if(!meta.isFile()||meta.size>5000000)throw new Error();
    return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(fd));
  } catch {
    throw new Error('Supply a readable UTF-8 '+name+' up to 5 MB in the chosen directory.');
  } finally {
    if(fd!==undefined)closeSync(fd);
  }
}

async function main(args) {
  const [op,folder,cut]=args;
  if(!op||op==='--help'||op==='-h'){console.log(help);return;}
  if(op==='demo'?args.length!==1:!['review','queue','fields','blind','labels','baseline','score','campaign','report'].includes(op)||!folder||args.length>(['queue','review','fields'].includes(op)?3:2))throw new Error(help);
  const dir=op==='demo'?fileURLToPath(new URL('./example/',import.meta.url)):folder;
  const files=Object.fromEntries(inputs.map(name=>[name,load(dir,name)]));
  const book=readBatch(files), batch=await fingerprint(files);
  if(op==='labels')return process.stdout.write(blankLabels(book,batch));
  if(op==='baseline')return process.stdout.write(emptyBenchmark(book,batch));
  if(op==='fields')return process.stdout.write(fieldCSV(review(book,cut)));
  if(op==='queue')return process.stdout.write(queueCSV(review(book,cut)));
  if(op==='campaign'||op==='report') {
    const result=diagnose(book,load(dir,'campaigns.csv'),load(dir,'enrollments.csv'));
    if(op==='report'){
      result.example=resolve(dir)===resolve(fileURLToPath(new URL('./example/',import.meta.url)));
      return process.stdout.write(report(result));
    }
    return console.log(JSON.stringify(result,null,2));
  }
  const data=op==='blind'?blind(book):op==='score'?score(book,batch,load(dir,'labels.csv'),load(dir,'baseline.csv')):review(book,cut);
  console.log(JSON.stringify({batch,...data},null,2));
}
main(process.argv.slice(2)).catch(err=>{console.error('STOP — '+err.message);process.exitCode=2;});
