const $=id=>document.getElementById(id);
const sample=JSON.parse($('example').textContent);
let db,now,initial,cut,active,filter='All',demo=true,attending=false;
const putText=(tag,txt='',cls='')=>{
  const e=document.createElement(tag); if(cls)e.className=cls;
  e.textContent=txt;return e;
};
function addButton(txt,selected,handle){
  const e=putText('button',txt);e.type='button';
  e.setAttribute('aria-pressed',String(selected));e.onclick=handle;return e;
}
const expand=(title,sub)=>{const e=putText('div');e.append(putText('b',title));if(sub)e.append(putText('small',sub));return e;};
const fmtTime=t=>t.slice(11,16)+(t.slice(17,19)==='00'?'':t.slice(16,19));
const day=t=>t.slice(0,10);
const stamp=t=>day(t)===day(db.m.as_of)?fmtTime(t):day(t)+' '+fmtTime(t);
const money=n=>(db.m.currency==='USD'?'$':db.m.currency==='EUR'?'€':db.m.currency+' ')+(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
const intentNames={quote:'Quote request',human:'Human requested',support:'Product support',stop_campaign:'Campaign opt-out',stop_all:'All contact stopped',demo:'Demo request',billing:'Billing',defer:'Deferred',referral:'Referral',away:'Away',ambiguous:'Unclear request',decline:'Declined'};
const taskNames={suppression:'Verify suppression',steward:'Check source access',association:'Confirm deal',resolve:'Resolve hold',sales:'Sales review',service:'Service review',human:'Person requested',pause:'Keep paused',clarify:'Clarify intent'};
const decisions={HOLD:'Hold',REVIEW:'Review',ROUTE:'Route'};
const fieldNames={seats:'Seats',sso:'Single sign-on',attendees:'Demo attendees'};
function state(r){return putText('span',decisions[r.decision],'status s'+r.decision)}
function title(r){return r.intents.map(x=>intentNames[x]).slice(0,2).join(' · ')||(r.gaps.length?'Evidence withheld':'Awaiting evidence')}
function warningText(r){
  const message=[];
  if(r.stop==='marketing')message.push('Keep campaigns stopped for this person. A requested response requires its own review.');
  if(r.stop==='all')message.push('Keep every contact channel stopped. Verify suppression internally.');
  if(r.coverage==='uncertain')message.push('Current restrictions are unresolved. Keep this contact on hold.');
  return message.join(' ');
}
function lead(r) {
  const f=r.fields.find(x=>x.field==='seats'), s=r.fields.find(x=>x.field==='sso');
  if(r.reasons.length)return [({
    full_stop:'Keep contact stopped',rep_edit:'A rep already edited this field',restricted:'Access has changed',wrong_link:'Check the record link',
    no_fit:'No listed plan fits',fork:'Two corrections disagree',unmatched:'Confirm the deal first',paused:'The buyer asked to wait',
    missing_need:'The quote is missing a requirement',missing_event:'A source is missing',competing_sources:'Several answers are still current'
  })[r.reasons[0]]||'Hold this change',reasons[r.reasons[0]]];
  if(r.notes.includes('audience_only')&&!r.changes.length)return ['Attendance is separate from seats','Route the demo to a person. No supported purchase quantity appears in these statements.'];
  if(r.notes.includes('confirm_quantity'))return ['Seats or demo attendees?','Ask what the count measures. Keep the proposed value out of the CRM until a person confirms it.'];
  if(r.comparison){
    const old=initial.rows.find(x=>x.case_id===r.case_id).fields.find(x=>x.field==='seats');
    const delta=old?.value&&old.value!==f.value?'The buyer revised the count from '+old.value+' to '+f.value+'. ':'';
    return [f.value+' seat'+(f.value==='1'?'':'s')+(s.value==='yes'?', with single sign-on':', no single sign-on required'),
      delta+(r.intents.includes('human')?'A person should review the requested quote. ':'Review the quote against these requirements. ')+
      (r.changes.length?'Check the proposed fields before updating the deal.':'The saved fields already match.')];
  }
  if(r.tasks.includes('pause'))return ['Keep the sequence paused','The response supplies no permission to restart outreach. Preserve the owner and deadline.'];
  if(r.tasks.includes('service'))return ['Route the service request','Keep the original deadline. A support or billing question does not establish buying intent.'];
  return [title(r),r.changes.length?'Review these fields with the deal owner.':'Route this request internally. Leave the deal unchanged.'];
}

function prices(r) {
  const box=$('price'),c=r.comparison;
  box.hidden=!c||c.status==='NONE';box.replaceChildren();
  if(box.hidden)return;
  const available=new Set(c.choices);
  const rows=db.plans.filter(p=>p.plan===r.current.plan||available.has(p.plan));
  const current=rows.find(p=>p.plan===r.current.plan);
  const high=Math.max(...rows.map(p=>Number(p.monthly_minor)),1);
  const plot=putText('div','','plot');
  const premium=c.current_premium_minor;
  const headline=c.status==='TIE'?'Several tiers tie for the lowest price':premium>0?money(premium)+' less per month for the stated needs':
    premium===0?'The current plan already fits':money(c.monthly_minor)+' per month covers the stated needs';
  box.setAttribute('aria-label',headline);
  box.append(putText('figcaption',(demo?'Fictional · ':'')+'Monthly price · '+db.m.currency),putText('p',headline,'claim'),plot);
  for(const p of rows.sort((a,b)=>Number(b.monthly_minor)-Number(a.monthly_minor))){
    const line=putText('div'),mark=putText('i','',available.has(p.plan)?'accent':'');
    mark.style.width=(100*Number(p.monthly_minor)/high)+'%';line.setAttribute('aria-hidden','true');line.append(mark);
    plot.append(putText('span',p.plan),line,putText('b',money(+p.monthly_minor)));
  }
  const why=current?'Current plan '+current.plan+(c.current_fits?' fits. ':' falls short. '):'No current plan supplied. ';
  box.append(putText('p',why+'Lowest adequate option'+(c.choices.length===1?'':'s')+' — '+c.choices.join(', ')+'. Only seats and single sign-on are priced.','note'));
}

function selectCase(r) {
  const card=$('focus'),facts=$('evidence');
  card.replaceChildren();facts.replaceChildren();
  const meta=putText('div','','caseinfo');
  meta.append(putText('span',r.case_id+' / '+r.owner),putText('span',(r.overdue?'Overdue · ':'Due ')+stamp(r.due_at)+' UTC',r.overdue?'warn':''),state(r));
  const [heading,desc]=lead(r);
  card.append(meta,putText('h1',heading),putText('p',desc,'lede'));
  const tasks=putText('div','','tasks');
  for(const t of r.tasks)tasks.append(putText('span',taskNames[t]));
  card.append(tasks);
  const notice=warningText(r);
  if(notice)card.append(putText('p',notice,'inset'));
  if(demo&&r.case_id==='Q-113'){
    const what=addButton(attending?'Restore the seat interpretation':'What if 32 means attendees?',attending,()=>{
      attending=!attending;
      const revised={...sample};
      if(attending)revised['events.csv']=sample['events.csv'].replace(',seats,32,,S1',',attendees,32,,');
      db=readBatch(revised);initial=review(db,db.m.first_cut);
      $('origin').textContent=attending?'Fictional · attendance scenario':'Fictional queue';
      filter='All';$('search').value='';setTime(cut);$('whatif').focus({preventScroll:true});
    });
    what.id='whatif';what.className='try';
    card.append(what);
  }
  prices(r);
  for(const code of [...r.reasons.slice(1),...r.notes]) {
    if(!['confirm_quantity','no_sales_request','paused','tie','uncertain_scope'].includes(code))facts.append(putText('p',reasons[code],'note'));
  }
  const fields=r.fields.filter(f=>f.status!=='ABSENT');
  if(fields.length)facts.append(putText('h3','Deal fields'));
  for (const f of fields){
    const line=putText('div','','field');
    const meaning={WITHHELD:'Withheld',SAME:'Matches',HOLD:'Held',PROPOSE:'Proposed'}[f.status];
    line.append(expand(fieldNames[f.field],meaning),expand(f.revision?(f.current||'Blank')+' → '+f.value:'Unresolved',f.revision?'CRM · '+f.revision+' / Basis · '+f.basis:'Compare the sources'));
    const cites=f.citation;
    line.append(cites?expand(cites.source+' · '+cites.edition,'Received '+stamp(cites.received)+' UTC'):expand('Check evidence',reasons[f.reason]));facts.append(line);
  }
  const history=putText('details');
  const citations=r.events;
  const prev=new Set(citations.map(e=>e.replaces).filter(Boolean));
  history.append(putText('summary','Source history · '+citations.length+' visible statements'));
  if(!citations.length)history.append(putText('p','No evidence can be shown at this time.','note'));
  for(const e of [...citations].reverse()){
    const row=putText('div','','event');
    const what=e.field==='intent'?intentNames[e.value]:fieldNames[e.field]+' · '+e.value;
    row.append(expand(stamp(e.received),'Received'),expand(what,'Observed '+stamp(e.occurred)+' · '+e.author),
      expand(e.source+' · '+e.edition,e.id+(e.replaces?' replaces '+e.replaces:'')+(prev.has(e.id)?' · superseded':'')));
    history.append(row);
  }
  facts.append(history,putText('p','Evidence through '+stamp(cut)+' UTC. The current CRM, access and contact checks apply at both times.','note'));
}
function rows(){
  const list=$('list'),term=$('search').value.trim().toLowerCase();
  const data=now.rows.filter(r=>(filter==='All'||(filter==='Stops'?['marketing','all'].includes(r.stop):r.decision===filter))&&
    (r.case_id+' '+r.owner+' '+title(r)+' '+r.intents.join(' ')+' '+r.tasks.join(' ')).toLowerCase().includes(term));
  $('count').textContent=data.length+' / '+now.rows.length;
  list.replaceChildren();
  function navigation(){
    const j=data.findIndex(x=>x.case_id===active);
    $('prevCase').disabled=j<=0;$('nextCase').disabled=j<0||j===data.length-1;
    $('position').textContent=data.length?(j+1)+' of '+data.length:'No cases';
    const move=delta=>{active=data[j+delta].case_id;rows();};
    $('prevCase').onclick=()=>move(-1);$('nextCase').onclick=()=>move(1);
  }
  if(!data.some(r=>r.case_id===active))active=data[0]?.case_id;
  navigation();
  for(const r of data){
    const id=r.case_id;
    const b=addButton('',active===id,()=>{
      active=id;
      for(const peer of list.children)peer.setAttribute('aria-pressed',String(peer===b));
      navigation();selectCase(r);$('focus').focus({preventScroll:true});
    });
    b.dataset.id=id;
    const head=putText('div','','rowline');head.append(putText('span',id,'mono'),state(r));
    b.append(head,putText('span',title(r),'rowtitle'),putText('span',r.owner+' · '+stamp(r.due_at)+(r.overdue?' · overdue':''),'mono'));
    list.append(b);
  }
  if(!data.length) {
    $('focus').replaceChildren(putText('p','No matches. Change the search or select All.','empty'));
    $('price').hidden=true;$('evidence').replaceChildren();return;
  }
  selectCase(data.find(r=>r.case_id===active));
  const sel=list.querySelector('[aria-pressed=true]');
  list.scrollLeft=Math.max(0,sel.offsetLeft-list.firstElementChild.offsetLeft);
  list.scrollTop=Math.max(0,sel.offsetTop-list.firstElementChild.offsetTop-95);
}
function setTime(t) {
  cut=t;now=review(db,cut);
  $('when').textContent=day(t)+' UTC';
  $('times').replaceChildren(...[db.m.first_cut,db.m.as_of].map(d=>addButton(stamp(d)+' UTC',cut===d,()=>{
    setTime(d);$('times').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  })));
  const counts={All:now.summary.cases,...now.summary,Stops:now.summary.stop_cases};
  const buttons=['All','HOLD','REVIEW','ROUTE','Stops'].map(k=>addButton((decisions[k]||k)+' '+counts[k],filter===k,e=>{
    filter=k;
    for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b===e.currentTarget));
    rows();
  }));
  $('filters').replaceChildren(...buttons);rows();
}
function install(data,synthetic) {
  db=readBatch(data);demo=synthetic;attending=false;
  initial=review(db,db.m.first_cut);
  filter='All';active=demo?'Q-101':null;$('search').value='';
  $('origin').textContent=demo?'Fictional queue':'Local · '+db.m.workspace;
  $('layout').hidden=false;$('alert').hidden=true;
  setTime(db.m.as_of);$('fields').disabled=$('save').disabled=false;
}
$('search').oninput=rows;
$('reset').onclick=()=>{install(sample,true);$('files').value='';};
$('open').onclick=()=>$('files').click();
$('files').onchange=async()=>{
  const selected=[...$('files').files];if(!selected.length)return;
  $('fields').disabled=$('save').disabled=true;$('layout').hidden=true;$('open').disabled=true;$('reset').disabled=true;
  try{
    const files={};
    must(selected.length===inputs.length&&inputs.every(name=>selected.some(f=>f.name===name)),'Choose all five template files together. Exclude the two scoring files.');
    for(const file of selected){
      must(file.size<=5000000,'A file exceeds 5 MB.');
      files[file.name]=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    }
    install(files,false);
  }catch(err){
    db=null;now=null;$('alert').hidden=false;$('alert').textContent='Import stopped. '+err.message+' Reopen the files or reset to the example.';
    $('origin').textContent='No batch loaded';
  }finally{$('files').value='';$('open').disabled=false;$('reset').disabled=false;}
};
function download(fields){
  if(!now)return;
  const blob=new Blob([fields?fieldCSV(now):queueCSV(now)],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=(attending?'scenario-':demo?'example-':'')+(fields?'fields-':'review-')+cut.replaceAll(':','')+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
};
$('save').onclick=()=>download(false);
$('fields').onclick=()=>download(true);
install(sample,true);
