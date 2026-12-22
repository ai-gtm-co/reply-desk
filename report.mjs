/* Render a portable read-only report from the same calculation as the terminal. */
export function report(data){
  const keys=[['any_reply','Any response'],['buyer_reply','Buyer response'],['direct_sales_question','Direct sales request'],['reviewable_sales','Sales review now'],['service_request','Service request'],['stop_in_reply','Stop requested'],['booked','Meeting booked'],['held','Meeting held']];
  const notes={window_open:'Window still open',delivery_unconfirmed:'Delivery unconfirmed',appointment_without_thread:'Booking without a linked thread',missing_reply_evidence:'Incomplete reply evidence',late_reply:'Reply after the window',sales_on_hold_now:'Sales request on hold'};
  const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const total=data.results.reduce((a,c)=>a+c.tally.enrolled,0);
  const closed=data.results.reduce((a,c)=>a+c.tally.mature,0);
  const unknown=data.results.some(c=>c.tally.unknown_reply||c.tally.unknown_delivery);
  const sameWindow=new Set(data.results.map(x=>x.hours)).size===1;
  const equal=!unknown&&sameWindow&&data.results.length===2&&data.results.every(c=>c.tally.delivered>0)&&
    data.results[0].tally.any_reply*data.results[1].tally.delivered===data.results[1].tally.any_reply*data.results[0].tally.delivered;
  const count=data.results.reduce((a,c)=>a+c.tally.unlinked_booking,0);
  const title=equal?'The same reply rate. What reached sales?':'Which replies reached sales?';
  function pane(c){
    const t=c.tally,ready=Boolean(c.any_reply_per_delivered);
    const percent=ready?(100*t.any_reply/t.delivered).toFixed(1)+'%':'Withheld';
    const bar=([key,name])=>{
      const x=t[key];
      const val=t.delivered&&ready?100*x/t.delivered:0;
      return '<div class="metric '+(key==='reviewable_sales'?'highlight':'')+'"><span>'+name+'</span><div class="track" aria-hidden="true"><i style="width:'+val+'%"></i></div><b>'+x+'</b></div>';
    };
    const exceptions=c.exceptions.map(e=>'<li><b>'+escape(e.member)+'</b> · '+escape(notes[e.reason]||e.reason)+'</li>').join('');
    return '<figure data-picture aria-label="'+escape(c.campaign)+' observations per confirmed delivery"><figcaption>'+escape(c.campaign)+' <small>'+c.hours+' h</small></figcaption>'+
     '<div class="stat"><strong>'+percent+'</strong><span>'+(ready?t.any_reply+' replies from '+t.delivered+' deliveries':'Observation gaps or zero deliveries')+'</span></div>'+
     '<p class="meta">'+t.enrolled+' contacts · '+t.open_window+' still open · '+t.bounced+' bounced</p>'+
     '<div class="plot">'+keys.map(bar).join('')+'</div>'+
     '<p class="caption">'+(ready?'The scale runs from zero to '+t.delivered+' confirmed deliveries.':'Raw counts only. '+t.unknown_delivery+' unknown deliveries and '+t.unknown_reply+' unresolved replies.')+'</p>'+
     '<div class="next">'+escape(c.next)+'</div><details open><summary>Exceptions · '+c.exceptions.length+'</summary><ul>'+exceptions+'</ul></details>'+
     '<p class="caption">Evidence through '+escape(c.covered_through)+'</p></figure>';
  }
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';base-uri \'none\'">'+
  '<title>Campaign review</title><style>'+styles+'</style></head><body><main><header><b>Reply desk</b><span>Offline campaign review</span></header>'+
  '<div class="kicker">'+(data.example?'Fictional example · ':'')+escape(data.as_of)+' · '+closed+' of '+total+' windows closed</div>'+
  '<h1>'+title+'</h1><p class="intro">Count one contact at a time. A single reply can contain a price question, a request for help and a campaign stop. The categories overlap.</p>'+
  (!sameWindow?'<p class="notice">The windows differ. Review these populations separately.</p>':'')+
  (unknown?'<p class="notice">Reconcile incomplete evidence before comparing campaigns.</p>':'')+
  '<section>'+data.results.map(pane).join('')+'</section>'+
  '<footer><h2>'+count+' '+(count===1?'booking needs':'bookings need')+' a thread check</h2><p>Meeting records stand on their own. A linked booking cannot establish which message caused it. A sales review never clears a contact restriction.</p>'+
  '<p>All rates use mature confirmed deliveries within each stated observation window. Sales review now applies current holds to requests observed in that window.</p></footer></main></body></html>\n';
}

const styles=`
:root{--green:#076858;--ink:#122f2c;--line:#d3dfd9;--muted:#4d6561;color-scheme:light}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 "Segoe UI",sans-serif;color:var(--ink);background:#f5f6f2;font-variant-numeric:tabular-nums}
main{max-width:1050px;width:92%;margin:0 auto 44px}
header,figcaption,.stat,.metric{display:flex;align-items:center;gap:15px}
header,figcaption{justify-content:space-between}
header{padding:20px 0;border-bottom:1px solid var(--line)}
header b{font-size:21px;letter-spacing:-.6px}
header span,small,.kicker,.caption,.meta{font-size:13px;color:var(--muted)}
.kicker{font:13px/1.5 Consolas,monospace;margin:35px 0 8px}
h1,h2,figure,p{margin:0}
h1{font-size:clamp(32px,4.2vw,48px);line-height:1.05;letter-spacing:-.05em;max-width:26ch}
p{max-width:76ch}.intro{font-size:16px;color:var(--muted);margin:14px 0 0}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:19px;margin:25px 0}
figure{padding:clamp(16px,2.6vw,30px);background:white;border:1px solid var(--line);border-radius:10px;overflow-wrap:anywhere}
figcaption{font-size:22px;letter-spacing:-.5px;font-weight:650;align-items:baseline}
small{white-space:nowrap;font-weight:400}
.stat{padding:12px 0 3px;align-items:baseline;gap:4px 12px;flex-wrap:wrap}.stat strong{font-size:33px;line-height:1.15;letter-spacing:-1.3px}
.plot{border-block:1px solid var(--line);margin:19px 0 10px;padding:11px 0}
.metric{font-size:14px;margin:9px 0;gap:10px}
.metric span{width:144px}.metric b{min-width:2ch;text-align:right}
.track{flex:1;background:#edf1ef;border-left:1px solid #97a9a1}
.track i{display:block;height:8px;background:#82968e}
.highlight{color:var(--green);font-weight:700}.highlight i{height:13px;background:var(--green)}
.next{margin:19px 0 10px;padding-left:12px;border-left:3px solid var(--green);font-weight:600}
details{padding:8px 0;font-size:14px}summary{cursor:pointer;font-weight:600}ul{padding-left:19px}
footer{border-top:1px solid var(--line);padding-top:20px}h2{letter-spacing:-.5px;font-size:20px}
footer p{color:var(--muted);margin-top:6px}
.notice{color:#94361f;margin:10px 0}
@media(max-width:690px){section{grid-template-columns:1fr}header span{text-align:right}.kicker{margin-top:23px}.metric{font-size:13px;gap:7px}.metric span{width:126px}.caption{font-size:12px}.stat strong{font-size:28px}}
@media print{main{width:100%}body{background:white}figure{break-inside:avoid}section{gap:8px}*{print-color-adjust:exact}}
`;
