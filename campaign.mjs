import {iso,review,table} from './engine.mjs';

const demand=(ok,why)=>{if(!ok)throw new Error(why);};
const id=v=>/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(v);
const key=v=>v.toLowerCase();
const positive=n=>/^[1-9]\d{0,4}$/.test(n);
const unique=(set,v,what)=>{
  demand(id(v)&&!set.has(key(v)),what+' must be a distinct identifier.');
  set.add(key(v));
};

export function diagnose(book,manifest,enrollments) {
  const cohorts=table(manifest,'campaigns.csv','campaign,count,hours,covered_through');
  const members=table(enrollments,'enrollments.csv','member,campaign,contact,sent_at,delivery,reported_at,case_id,meeting,booked_at,held_at');
  const m=book.m;
  demand(cohorts.length>0,'Supply at least one campaign.');
  const memberKeys=new Set(),meetingKeys=new Set(),contacts=new Set(),caseKeys=new Set(),names=new Set();
  const groups=new Map();
  const decisions=new Map(review(book).rows.map(r=>[r.case_id,r]));
  for(const c of cohorts) {
    unique(names,c.campaign,'Campaign');
    demand(positive(c.count)&&positive(c.hours)&&Number(c.hours)<=8760&&iso(c.covered_through)&&c.covered_through<=m.as_of,
      'Invalid expected population, elapsed-hour window or coverage time in campaigns.csv.');
    groups.set(c.campaign,{...c,rows:[]});
  }
  for(const [i,row] of members.entries()) {
    const where='enrollments.csv row '+(i+2);
    unique(memberKeys,row.member,where+' member');
    unique(contacts,row.contact,where+' contact across this comparison');
    const bucket=groups.get(row.campaign);
    demand(bucket&&iso(row.sent_at)&&row.sent_at<=m.as_of,where+' needs a known campaign and valid submission time.');
    demand(['delivered','bounce','unknown'].includes(row.delivery)&&
      (row.delivery==='unknown'?!row.reported_at:iso(row.reported_at)&&row.reported_at>=row.sent_at&&row.reported_at<=m.as_of),
      where+' has inconsistent delivery evidence.');
    if(row.case_id) {
      unique(caseKeys,row.case_id,where+' case');
      const c=book.roster.get(row.case_id);
      demand(c&&c.origin==='campaign'&&c.contact===row.contact,where+' needs the exact campaign case and contact.');
    }
    if(row.meeting) {
      unique(meetingKeys,row.meeting,where+' meeting');
      demand(iso(row.booked_at)&&row.booked_at>=row.sent_at&&row.booked_at<=m.as_of&&
        (!row.held_at||iso(row.held_at)&&row.held_at>=row.booked_at&&row.held_at<=m.as_of),where+' has an invalid appointment interval.');
    } else demand(!row.booked_at&&!row.held_at,where+' needs an appointment identifier.');
    demand(row.delivery!=='bounce'||(!row.case_id&&!row.meeting),where+' links an outcome to a bounced enrollment. Reconcile manually.');
    bucket.rows.push(row);
  }
  demand(book.cases.every(c=>c.origin!=='campaign'||caseKeys.has(key(c.case_id))),'A registered campaign thread is missing from enrollments.csv.');
  const results=[];
  for(const c of groups.values()) {
    demand(c.rows.length===Number(c.count),'The enrollment roster disagrees with the control total for '+c.campaign+'.');
    const tally={enrolled:c.rows.length,mature:0,open_window:0,bounced:0,unknown_delivery:0,delivered:0,unknown_reply:0,
      any_reply:0,buyer_reply:0,automatic_only:0,service_request:0,direct_sales_question:0,reviewable_sales:0,
      stop_in_reply:0,booked:0,held:0,unlinked_booking:0};
    const exceptions=[];
    for(const r of c.rows) {
      const end=Date.parse(r.sent_at)+Number(c.hours)*3600000;
      const inside=t=>Boolean(t)&&Date.parse(t)<=end;
      const note=why=>exceptions.push({member:r.member,reason:why});
      if(end>Date.parse(c.covered_through)){tally.open_window++;note('window_open');continue;}
      tally.mature++;
      if(r.delivery==='unknown'||!inside(r.reported_at)){tally.unknown_delivery++;note('delivery_unconfirmed');continue;}
      if(r.delivery==='bounce'){tally.bounced++;continue;}
      tally.delivered++;
      if(inside(r.booked_at))tally.booked++;
      if(inside(r.held_at))tally.held++;
      if(!r.case_id){
        if(inside(r.booked_at)){tally.unlinked_booking++;note('appointment_without_thread');}
        continue;
      }
      const q=decisions.get(r.case_id);
      if(q.coverage!=='covered'){tally.unknown_reply++;note('missing_reply_evidence');continue;}
      demand(q.events.every(e=>e.occurred>=r.sent_at),'A linked statement predates submission. Resolve the thread identity for '+r.member+'.');
      const events=q.events.filter(e=>inside(e.received));
      if(!events.length){note('late_reply');continue;}
      tally.any_reply++;
      if(events.every(e=>e.author==='system'))tally.automatic_only++;
      const buyer=events.filter(e=>e.author==='buyer');
      if(buyer.length)tally.buyer_reply++;
      const contains=(arr,values)=>arr.some(e=>e.field==='intent'&&values.includes(e.value));
      if(contains(buyer,['billing','support']))tally.service_request++;
      if(contains(events,['stop_campaign','stop_all']))tally.stop_in_reply++;
      if(contains(buyer,['quote','demo'])){
        tally.direct_sales_question++;
        if(q.decision!=='HOLD')tally.reviewable_sales++;
        else note('sales_on_hold_now');
      }
    }
    demand(tally.mature===tally.bounced+tally.delivered+tally.unknown_delivery,'Unbalanced campaign counts.');
    const rate=n=>tally.delivered&&!tally.unknown_delivery&&!tally.unknown_reply?
      {numerator:tally[n],denominator:tally.delivered}:null;
    const next=tally.unknown_delivery||tally.unknown_reply?'Resolve missing evidence before comparing rates.':
      !tally.delivered?'Wait for a mature, confirmed delivery.':
      tally.direct_sales_question>tally.reviewable_sales?'Inspect held sales requests before editing the campaign.':
      tally.any_reply>tally.buyer_reply?'Separate automatic and indirect responses before assessing relevance.':
      tally.service_request?'Check service routing independently from sales.':'Review outcomes on another mature cohort before drawing a conclusion.';
    results.push({campaign:c.campaign,hours:Number(c.hours),covered_through:c.covered_through,tally,
      any_reply_per_delivered:rate('any_reply'),reviewable_sales_per_delivered:rate('reviewable_sales'),exceptions,next});
  }
  return {schema:'campaign-review/1',as_of:m.as_of,scope:'current_review_of_mature_contacts',authority:'none',external_actions:0,results};
}
