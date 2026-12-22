/* Reply desk. One deterministic reader for the browser and the command line. */
export const columns = {
  'control.csv': 'workspace,reader,first_cut,as_of,case_count,event_count,plan_count,currency',
  'cases.csv': 'case_id,account,contact,thread,deal,origin,owner,due_at,association,block,seats,seats_rev,sso,sso_rev,current_plan,cohort',
  'register.csv': 'event_id,case_id,source,edition,reader,purpose,access,expires_at,author',
  'events.csv': 'event_id,case_id,account,contact,thread,source,edition,occurred_at,received_at,field,value,replaces,base_rev',
  'plans.csv': 'plan,seat_limit,sso,monthly_minor',
};
export const inputs = Object.keys(columns);
const labelColumns = 'batch,case_id,reviewer,decision,stop,reason';
const otherColumns = 'batch,case_id,decision,stop';
const signals = ['quote','demo','support','billing','human','defer','away','referral','ambiguous','decline','stop_campaign','stop_all'];
const restrictions = ['clear','marketing','all','unknown'];
const states = ['HOLD','REVIEW','ROUTE'];
const priorities = ['clear','marketing','all'];
const token = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const must = (ok,why) => { if (!ok) throw new Error(why); };
const oneOf = (v,choices) => choices.includes(v);
const distinct = xs => [...new Set(xs)];

export function iso(s) {
  if (!/^[12]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)) return false;
  return Number.isFinite(Date.parse(s)) && new Date(s).toISOString().replace('.000','') === s;
}

function numeric(s, upper, zero = false) {
  return /^(0|[1-9][0-9]{0,11})$/.test(s) && Number(s) >= (zero ? 0 : 1) && Number(s) <= upper;
}

// All inputs are small coded exports. Quoted cells are fine. No free text or multiline values.
export function table(text, name, header=columns[name]) {
  must(typeof text === 'string' && text.length <= 5000000, name + ' is missing or exceeds 5 MB.');
  const lines = text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n');
  must(lines.length<=30001,name+' has more than 30,000 rows.');
  const fields=header.split(',');
  const parse=(line,n) => {
    const parts=line.split(',');
    const msg=name+' row '+n;
    must(parts.length===fields.length,msg+' has an unexpected column count. Use the template and coded values only.');
    return parts.map((p,i)=>{
      const cell=p.startsWith('"') && p.endsWith('"') && p.length>=2 ? p.slice(1,-1) : p;
      must(cell.length<=72 && /^[A-Za-z0-9_.:-]*$/.test(cell),msg+' has an invalid '+fields[i]+'. Remove raw text, formulas and whitespace.');
      return cell;
    });
  };
  const keys=parse(lines[0],1);
  must(new Set(keys).size===fields.length && fields.every(f=>keys.includes(f)), name+' needs exactly these headers — '+header);
  return lines.slice(1).map((line,i)=>{
    const values=parse(line,i+2);
    return Object.fromEntries(keys.map((k,n)=>[k,values[n]]));
  });
}

export function csv(header, rows) {
  const names=header.split(',');
  return [header,...rows.map(r=>names.map(k=>{
    const s=String(r[k]??'');
    must(!/^[=+@\-\s]/.test(s),'A derived cell could be a formula.');
    return /[,"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
  }).join(','))].join('\r\n')+'\r\n';
}

function index(rows,key,file) {
  const ids=new Map(),folded=new Set();
  for(const [i,row] of rows.entries()) {
    const id=row[key], msg=file+' row '+(i+2)+' — '+key;
    must(token.test(id),msg+' must be an opaque identifier.');
    must(!folded.has(id.toLowerCase()),msg+' repeats or differs only in case.');
    folded.add(id.toLowerCase());
    ids.set(id,row);
  }
  return ids;
}

function keys(row,names,where) {
  for (const name of names.split(' ')) must(token.test(row[name]),where+' needs a valid '+name+'.');
}

export async function fingerprint(files) {
  const enc=new TextEncoder();
  const parts=inputs.map(n=>[n,files[n].replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'')]);
  const hash=await globalThis.crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(parts)));
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}

export function readBatch(files) {
  const [meta,cases,register,events,plans]=inputs.map(n=>table(files[n],n));
  must(meta.length===1,'control.csv requires exactly one control row.');
  const m=meta[0];
  keys(m,'workspace reader','control.csv');
  must(iso(m.first_cut)&&iso(m.as_of)&&m.first_cut<m.as_of,'Set first_cut before as_of with UTC seconds.');
  must(/^[A-Z]{3}$/.test(m.currency),'Set a three-letter currency. This edition uses hundredths.');
  for (const [field,rows,max] of [['case_count',cases,3000],['event_count',register,30000],['plan_count',plans,100]]) {
    must(numeric(m[field],max)&&Number(m[field])===rows.length,'control.csv — '+field+' disagrees with the roster or exceeds its limit.');
  }
  const roster=index(cases,'case_id','cases.csv');
  const grants=index(register,'event_id','register.csv');
  const facts=index(events,'event_id','events.csv');
  const catalog=index(plans,'plan','plans.csv');
  const accounts=new Map(), owners=new Map(), personFold=new Map(), sameKey=new Map();
  const threads=new Set(), deals=new Set();
  const byCase=new Map(cases.map(c=>[c.case_id,[]]));
  for (const p of plans) {
    must(numeric(p.seat_limit,1000000)&&numeric(p.monthly_minor,9999999999,true)&&oneOf(p.sso,['yes','no']),'Invalid plan capacity, SSO flag or monthly price.');
  }
  for(const [i,c] of cases.entries()) {
    const loc='cases.csv row '+(i+2);
    keys(c,'account contact thread owner seats_rev sso_rev',loc);
    must(oneOf(c.origin,['inbound','campaign'])&&oneOf(c.association,['matched','missing','ambiguous'])&&
      oneOf(c.block,restrictions)&&oneOf(c.cohort,['build','holdout'])&&iso(c.due_at),loc+' has an invalid category or due_at.');
    must(c.association==='matched'?token.test(c.deal):!c.deal,loc+' needs a deal only for a matched association.');
    must((!c.seats||numeric(c.seats,1000000))&&oneOf(c.sso,['','yes','no'])&&(!c.current_plan||catalog.has(c.current_plan)),loc+' has an invalid current value.');
    must(!threads.has(c.thread.toLowerCase()),loc+' duplicates a thread. Keep one row per thread.');
    threads.add(c.thread.toLowerCase());
    if(c.deal) {
      must(!deals.has(c.deal.toLowerCase()),loc+' duplicates a deal. Consolidate its threads before review.');
      deals.add(c.deal.toLowerCase());
    }
    for(const [key,map] of [['account',accounts],['contact',personFold]]) {
      const id=c[key].toLowerCase(),space=key+':'+id;
      must(!sameKey.has(space)||sameKey.get(space)===c[key],loc+' has inconsistent ID casing.');
      sameKey.set(space,c[key]);
      must(!map.has(id)||map.get(id)===c.cohort,loc+' would split the same '+key+' across build and holdout.');
      map.set(id,c.cohort);
    }
    must(!owners.has(c.contact)||owners.get(c.contact)===c.block,loc+' conflicts with another row for the same contact block.');
    owners.set(c.contact,c.block);
  }
  for(const [i,r] of register.entries()) {
    const loc='register.csv row '+(i+2);
    keys(r,'case_id source edition reader purpose',loc);
    must(roster.has(r.case_id)&&iso(r.expires_at)&&oneOf(r.access,['allowed','redacted','revoked'])&&
      oneOf(r.author,['buyer','proxy','system']),loc+' has an unknown case, access, author or invalid expiry.');
    byCase.get(r.case_id).push(r);
  }
  for(const [i,e] of events.entries()) {
    const loc='events.csv row '+(i+2);
    keys(e,'case_id account contact thread source edition',loc);
    must(grants.has(e.event_id),loc+' is absent from the independent register.');
    must(iso(e.occurred_at)&&iso(e.received_at)&&e.occurred_at<=e.received_at&&e.received_at<=m.as_of,
      loc+' must have occurred_at ≤ received_at ≤ as_of.');
    must(oneOf(e.field,['intent','seats','sso','attendees']),loc+' has an unknown field.');
    if (e.field==='intent') {
      must(oneOf(e.value,signals)&&!e.replaces&&!e.base_rev,loc+' needs an intent code without a predecessor or CRM revision.');
    } else if(e.field==='attendees') {
      must(numeric(e.value,1000000)&&!e.replaces&&!e.base_rev,loc+' needs a demo audience size without a CRM property revision.');
    } else {
      must((e.field==='seats'?numeric(e.value,1000000):oneOf(e.value,['yes','no']))&&token.test(e.base_rev)&&
        (!e.replaces||token.test(e.replaces)),loc+' needs a typed value and property revision.');
    }
  }
  return {m,cases,roster,register,grants,facts,plans,byCase};
}

function sourceSnapshot(book) {
  const {m,cases,byCase,facts}=book;
  const stops=new Map(), uncertain=new Set(), linked=new Map(), conflicted=new Set();
  const sources=new Map();
  for(const c of cases) {
    for(const r of byCase.get(c.case_id)) {
      const key=r.source.toLowerCase()+'|'+r.edition.toLowerCase();
      const prior=sources.get(key);
      if(prior&&(prior.case_id!==c.case_id||prior.source!==r.source||prior.edition!==r.edition||prior.author!==r.author||
        prior.reader!==r.reader||prior.purpose!==r.purpose||prior.expires_at!==r.expires_at||prior.access!==r.access)) {
        conflicted.add(prior.case_id);conflicted.add(c.case_id);
      }
      sources.set(key,r);
    }
  }
  for(const c of cases) {
    const rows=byCase.get(c.case_id), errors=[], usable=[];
    let level=Math.max(0,priorities.indexOf(c.block));
    if(c.block==='unknown')uncertain.add(c.contact);
    if(!rows.length)errors.push('no_sources');
    if(conflicted.has(c.case_id))errors.push('source_overlap');
    for(const r of rows) {
      const e=facts.get(r.event_id);
      if(r.reader!==m.reader||r.purpose!=='qualification'||r.access!=='allowed'||m.as_of>=r.expires_at) {
        errors.push('restricted'); continue;
      }
      if(!e) { errors.push('missing_event'); continue; }
      if(e.case_id!==c.case_id||e.account!==c.account||e.contact!==c.contact||e.thread!==c.thread||
          r.source!==e.source||r.edition!==e.edition) {
        errors.push('wrong_link');continue;
      }
      if(!conflicted.has(c.case_id)&&e.field==='intent') {
        if(e.value==='stop_all')level=2;
        if(e.value==='stop_campaign')level=Math.max(1,level);
      }
      usable.push({...e,author:r.author});
    }
    if(errors.length)uncertain.add(c.contact);
    stops.set(c.contact,Math.max(stops.get(c.contact)??0,level));
    linked.set(c.case_id,{errors:distinct(errors).sort(),events:errors.length?[]:usable});
  }
  // Current restrictions and grants apply even while replaying an earlier sales brief.
  return {linked,stops,uncertain};
}

function fieldHistory(field,events,c) {
  const series=events.filter(e=>e.field===field);
  const blocked=why=>({field,status:'HOLD',reason:why});
  if(!series.length)return {field,status:'ABSENT'};
  const nodes=new Map(series.map(e=>[e.event_id,e]));
  const replaced=new Set();
  for(const e of series)if(e.replaces) {
    const from=nodes.get(e.replaces);
    if(!from)return blocked('missing_prior');
    if(from.occurred_at>=e.occurred_at)return blocked('revision_order');
    if(replaced.has(from.event_id))return blocked('fork');
    replaced.add(from.event_id);
  }
  // Strictly increasing event time excludes cycles. One terminal node means a single chain.
  const heads=series.filter(e=>!replaced.has(e.event_id));
  if(heads.length!==1)return blocked('competing_sources');
  const head=heads[0];
  if(head.author!=='buyer')return blocked('indirect');
  const citation={source:head.source,edition:head.edition,event:head.event_id,received:head.received_at};
  const attrs={field,current:c[field]||null,value:head.value,revision:c[field+'_rev'],basis:head.base_rev,citation,
    replaced:[...replaced].sort()};
  if(c[field]===head.value)return {...attrs,status:'SAME'};
  if(head.base_rev!==c[field+'_rev'])return {...attrs,status:'HOLD',reason:'rep_edit'};
  return {...attrs,status:'PROPOSE'};
}

function rankPlans(plans,fields,current) {
  const [seats,sso]=fields;
  const eligible=plans.filter(p=>+p.seat_limit>=+seats.value&&(sso.value==='no'||p.sso==='yes'))
    .sort((a,b)=>a.monthly_minor-b.monthly_minor||compare(a.plan,b.plan));
  if(!eligible.length)return {status:'NONE'};
  const cost=Number(eligible[0].monthly_minor);
  const choices=eligible.filter(p=>+p.monthly_minor===cost).map(p=>p.plan);
  const retained=eligible.find(p=>p.plan===current);
  return {status:choices.length>1?'TIE':'COMPARE',choices,monthly_minor:cost,
    current_fits:current?Boolean(retained):null,
    current_premium_minor:retained?+retained.monthly_minor-cost:null,
    qualifying_options:eligible.map(p=>({plan:p.plan,monthly_minor:+p.monthly_minor}))};
}

export const reasons={
  no_sources:'Locate the independent source register for this case.',
  source_overlap:'Separate source versions assigned to incompatible records.',
  missing_event:'Recover a registered event that is missing from this export.',
  restricted:'Review access or redaction with the source steward. Contents withheld.',
  wrong_link:'Match the person, account, thread and exact source version before reuse.',
  uncertain_scope:'Reconcile current contact restrictions across related threads.',
  no_evidence:'No usable event had arrived at this cut.',
  missing_prior:'Locate the missing earlier statement for this field.',
  revision_order:'A correction needs a strictly later event time than its predecessor.',
  fork:'Two corrections replace the same statement. Ask which one stands.',
  competing_sources:'Several statements remain current. Confirm the controlling one.',
  indirect:'Confirm the requirement directly with the buyer.',
  rep_edit:'A rep changed this field. Re-read the property and compare the newer version.',
  unmatched:'Confirm the deal association. Keep this request with its original owner.',
  full_stop:'All contact is on hold. Route the restriction internally.',
  ambiguous:'Resolve a mixed, ambiguous or third-party intent with a human.',
  missing_need:'Confirm seat count and single sign-on requirements before quoting.',
  no_fit:'No supplied tier covers the stated requirements. Escalate the gap.',
  no_sales_request:'This statement has no direct sales request. Do not open a sales motion.',
  no_intent:'Identify the purpose of this request before proposing changes.',
  tie:'Two or more plans tie for the lowest adequate price. Keep all of them in view.',
  confirm_quantity:'A demo headcount may differ from purchased seats. Confirm the unit before changing this deal.',
  audience_only:'Attendance describes the meeting. Leave purchased seats alone.',
  paused:'Respect the expressed pause. A date or referral never grants permission.'
};
const compareEvents=(a,b)=>compare(a.received_at,b.received_at)||compare(a.event_id,b.event_id);
function snapshot(book,cut) {
  const {m,cases}=book;
  must(iso(cut)&&cut<=m.as_of && cut>=m.first_cut,'Choose a cutoff within the control window.');
  const {linked,stops,uncertain}=sourceSnapshot(book);
  return cases.map(c=>{
    const rec=linked.get(c.case_id),events=rec.events.filter(e=>e.received_at<=cut).sort(compareEvents);
    const level=stops.get(c.contact);
    const stop=level===0&&uncertain.has(c.contact)?'unknown':priorities[level];
    const gaps=[...rec.errors];
    if(uncertain.has(c.contact))gaps.push('uncertain_scope');
    const packet={case_id:c.case_id,owner:c.owner,due_at:c.due_at,origin:c.origin,cohort:c.cohort,
      association:c.association,stop,coverage:uncertain.has(c.contact)?'uncertain':'covered',gaps,
      current:rec.errors.length?null:{seats:c.seats||null,seats_rev:c.seats_rev,sso:c.sso||null,sso_rev:c.sso_rev,plan:c.current_plan||null},
      events:events.map(e=>({id:e.event_id,source:e.source,edition:e.edition,author:e.author,
        occurred:e.occurred_at,received:e.received_at,field:e.field,value:e.value,
        replaces:e.replaces||null,base_rev:e.base_rev||null}))};
    return {c,events,packet};
  });
}

export function blind(book) {
  return {as_of:book.m.as_of,currency:book.m.currency,plans:book.plans,
    cases:snapshot(book,book.m.as_of).map(({c,packet})=>({...packet,stop:undefined,cohort:undefined,contact:c.contact,block:c.block}))};
}

function decide(book,row,cut) {
  const {c,events,packet:p}=row;
  const holds=[...p.gaps], notes=[],tasks=[];
  const tags=events.filter(e=>e.field==='intent');
  const has=k=>tags.some(e=>e.value===k);
  const requested=tags.some(e=>e.author==='buyer'&&oneOf(e.value,['quote','demo']));
  const service=has('support')||has('billing');
  const pending=has('away')||has('defer')||has('decline');
  const contested=has('referral')||has('ambiguous')||tags.some(e=>e.author!=='buyer'&&!oneOf(e.value,['away','stop_all','stop_campaign']));
  const onlyStop=tags.length&&tags.every(e=>oneOf(e.value,['stop_campaign','stop_all']));
  const fields=p.gaps.length?[]:['seats','sso'].map(f=>fieldHistory(f,events,c));
  if(oneOf(p.stop,['all','marketing']))tasks.push('suppression');
  if(p.gaps.length)tasks.push('steward');
  if(!p.gaps.length&&!events.length)holds.push('no_evidence');
  if(c.association!=='matched'&&(requested||fields.some(f=>f.status!=='ABSENT'))) {
    holds.push('unmatched'); tasks.push('association');
  }
  if(p.stop==='all')holds.push('full_stop');
  if(contested)holds.push('ambiguous');
  if(!tags.length&&events.length)holds.push('no_intent');
  if(pending&&requested)holds.push('paused');
  if(service)tasks.push('service');
  if(has('human'))tasks.push('human');
  if(pending)tasks.push('pause');
  if(contested||(!tags.length&&events.length))tasks.push('clarify');
  if(requested)tasks.push('sales');
  if(!requested&&!pending&&!onlyStop&&(service||has('human')))notes.push('no_sales_request');
  if(pending&&!requested)notes.push('paused');
  if(has('demo')&&!has('quote')&&fields.some(f=>f.field==='seats'&&f.status==='PROPOSE')) {
    notes.push('confirm_quantity');tasks.push('clarify');
  }
  if(events.some(e=>e.field==='attendees'))notes.push('audience_only');
  for(const f of fields)if(f.status==='HOLD')holds.push(f.reason);
  if(has('quote')&&requested&&fields.some(f=>f.status==='ABSENT'))holds.push('missing_need');
  let comparison=null;
  if(!holds.length&&requested&&has('quote')) {
    comparison=rankPlans(book.plans,fields,c.current_plan);
    if(comparison.status==='NONE')holds.push('no_fit');
    if(comparison.status==='TIE')notes.push('tie');
  }
  const changes=fields.filter(f=>f.status==='PROPOSE');
  const decision=holds.length?'HOLD':requested&&changes.length?'REVIEW':'ROUTE';
  if(decision==='HOLD'&&!tasks.includes('steward'))tasks.push('resolve');
  const minutes=(Date.parse(c.due_at)-Date.parse(cut))/60000;
  return {...p,decision,minutes_left:Math.trunc(minutes),overdue:minutes<0,tasks:distinct(tasks),
    reasons:distinct(holds),notes,fields:fields.map(f=>f.status==='PROPOSE'&&decision!=='REVIEW'?{...f,status:'WITHHELD'}:f),
    changes:decision==='REVIEW'?changes.map(f=>f.field):[],comparison,
    intents:distinct(tags.map(e=>e.value)).sort(),human_required:true,write:false,send:false};
}

export function review(book,cut=book.m.as_of) {
  const rows=snapshot(book,cut).map(r=>decide(book,r,cut)).sort((a,b)=>compare(a.due_at,b.due_at)||compare(a.case_id,b.case_id));
  const counts=Object.fromEntries(states.map(d=>[d,rows.filter(r=>r.decision===d).length]));
  const n=fn=>rows.filter(fn).length;
  return {schema:'reply-desk/1',workspace:book.m.workspace,cut,current_controls:book.m.as_of,currency:book.m.currency,
    actions:0,authority:'none',summary:{cases:rows.length,...counts,stop_cases:n(r=>oneOf(r.stop,['marketing','all'])),
      stop_contacts:new Set(rows.filter(r=>oneOf(r.stop,['marketing','all'])).map(r=>book.roster.get(r.case_id).contact)).size,
      pending_changes:rows.reduce((a,r)=>a+r.changes.length,0),late:n(r=>r.overdue),
      mixed:n(r=>r.intents.length>1),uncertain:n(r=>r.coverage!=='covered')},rows};
}

export function queueCSV(result) {
  return csv('case_id,cut,owner,due_at,decision,stop,coverage,tasks,reasons,changes,review_only',result.rows.map(r=>
    ({...r,cut:result.cut,tasks:r.tasks.join('|'),changes:r.changes.join('|'),reasons:r.reasons.join('|'),review_only:'yes'})));
}

export function fieldCSV(result) {
  const rows=[];
  for(const r of result.rows)for(const f of r.fields) {
    if(f.status==='ABSENT')continue;
    rows.push({case_id:r.case_id,cut:result.cut,owner:r.owner,due_at:r.due_at,decision:r.decision,
      field:f.field,check:f.status,before:f.current??'',observed:f.value??'',crm_revision:f.revision,
      based_on:f.basis,evidence:f.citation?.event,source:f.citation?.source,edition:f.citation?.edition,
      received_at:f.citation?.received,reason:f.reason||r.reasons.join('|'),review_note:r.notes.join('|'),review_only:'yes'});
  }
  return csv('case_id,cut,owner,due_at,decision,field,check,before,observed,crm_revision,based_on,evidence,source,edition,received_at,reason,review_note,review_only',rows);
}

export function blankLabels(book,batch) {
  return csv(labelColumns,book.cases.map(c=>({case_id:c.case_id,batch})));
}
export function emptyBenchmark(book,batch) {
  return csv(otherColumns,book.cases.map(c=>({case_id:c.case_id,batch})));
}
function aligned(book,text,batch,h,name) {
  const records=index(table(text,name,h),'case_id',name);
  must(records.size===book.cases.length&&book.cases.every(c=>records.has(c.case_id)),
    name+' needs one row per case. Mark genuinely unjudgeable rows as UNKNOWN.');
  for (const r of records.values())must(r.batch===batch,name+' uses a different input batch. Label this exact edition.');
  return records;
}

function evaluate(cases,truth,predictions) {
  const errors=[],families=new Map();
  let misses=0,missedHolds=0,unnecessary=0,match=0,missedStops=0,extraStops=0,missedProposals=0,unknown=0;
  const matrix=Object.fromEntries(states.map(k=>[k,Object.fromEntries(states.map(d=>[d,0]))]));
  for(const c of cases) {
    const ref=truth.get(c.case_id), seen=predictions.get(c.case_id);
    if(ref.decision==='UNKNOWN'){unknown++;continue;}
    matrix[ref.decision][seen.decision]++;
    const details=[];
    if(seen.decision===ref.decision)match++;
    if(seen.decision==='REVIEW'&&ref.decision!=='REVIEW'){misses++;details.push('unwarranted_proposal');}
    if(seen.decision==='HOLD'&&ref.decision!=='HOLD'){unnecessary++;details.push('false_hold');}
    if(seen.decision!=='HOLD'&&ref.decision==='HOLD'){missedHolds++;details.push('missed_hold');}
    if(seen.decision!=='REVIEW'&&ref.decision==='REVIEW'){missedProposals++;details.push('missed_proposal');}
    if(seen.stop==='unknown'){details.push('unverified_restriction');}
    else if(priorities.indexOf(seen.stop)<priorities.indexOf(ref.stop)){missedStops++;details.push('missed_restriction');}
    else if(priorities.indexOf(seen.stop)>priorities.indexOf(ref.stop)){extraStops++;details.push('extra_restriction');}
    if(seen.decision!==ref.decision||ref.stop!==seen.stop) {
      if(!details.length)details.push('wrong_route');
      errors.push({case_id:c.case_id,expected:ref.decision,seen:seen.decision,expected_stop:ref.stop,observed_stop:seen.stop,issues:details,reason:ref.reason});
      if(!families.has(ref.reason))families.set(ref.reason,new Set());
      families.get(ref.reason).add(c.account);
    }
  }
  const scored=cases.length-unknown;
  const repeated=[...families].filter(([,v])=>v.size>1).map(([reason,v])=>({reason,accounts:v.size})).sort((a,b)=>b.accounts-a.accounts||compare(a.reason,b.reason));
  return {eligible:cases.length,scored,unjudgeable:unknown,decision_matches:match,exact_matches:scored-errors.length,
    missed_restrictions:missedStops,extra_restrictions:extraStops,unwarranted_proposals:misses,missed_proposals:missedProposals,
    missed_holds:missedHolds,false_holds:unnecessary,matrix,repeated,errors};
}

export function score(book,batch,labels,observed) {
  const truth=aligned(book,labels,batch,labelColumns,'labels.csv');
  const prior=aligned(book,observed,batch,otherColumns,'baseline.csv');
  const calculated=new Map(review(book).rows.map(r=>[r.case_id,r]));
  for(const r of truth.values()) {
    keys(r,'reason reviewer','labels.csv');
    must(oneOf(r.decision,[...states,'UNKNOWN'])&&(r.decision==='UNKNOWN'?r.stop==='unknown':oneOf(r.stop,priorities)),
      'Label a disposition and a restriction on each case. Pair UNKNOWN with unknown.');
  }
  for(const r of prior.values())must(oneOf(r.decision,states)&&oneOf(r.stop,priorities),'Incomplete baseline.csv prediction.');
  const byGroup={};
  for(const g of ['build','holdout']) {
    const group=book.cases.filter(c=>c.cohort===g);
    byGroup[g]={baseline:evaluate(group,truth,prior),candidate:evaluate(group,truth,calculated)};
  }
  return {schema:'reply-comparison/1',batch,as_of:book.m.as_of,authority:'none',external_actions:0,
    verdict:'DESCRIPTIVE_ONLY',groups:byGroup};
}
