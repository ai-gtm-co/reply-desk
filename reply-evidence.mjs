// One authorized buyer reply. Local evidence, explicit review and the existing decision engine.
import {createHash} from 'node:crypto'
import {lstatSync, readFileSync, realpathSync, writeFileSync} from 'node:fs'
import {dirname, join, relative, resolve, sep} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {columns, csv, iso, readBatch, review, table} from './engine.mjs'

const ROOT = dirname(fileURLToPath(import.meta.url))
const sha = raw => createHash('sha256').update(raw).digest('hex')
const token = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/
const sourceHeader = 'workspace,reader,first_cut,as_of,currency,source,edition,case_id,account,contact,thread,author,purpose,access,expires_at,occurred_at,received_at,sha256'
const decisionHeader = 'basis,reviewer,at,candidate,decision'
const names = ['source.csv','cases.csv','plans.csv','fields.csv','message.txt']
const must = (ok, code) => { if (!ok) throw new Error(code) }
const read = name => {
  const file = resolve(name)
  const stat = lstatSync(file)
  must(stat.isFile() && stat.size > 0 && stat.size <= 262144 && realpathSync(file) === file, 'FILE')
  const raw = readFileSync(file)
  const text = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw)
  must(!text.includes('\0') && raw.length === stat.size, 'BYTES')
  return {text, hash:sha(raw)}
}
function single(rows) {
  must(rows.length === 1, 'ONE_MESSAGE')
  return rows[0]
}

function access(files) {
  const m = single(table(files['source.csv'].text,'source.csv',sourceHeader))
  const c = single(table(files['cases.csv'].text,'cases.csv'))
  for (const k of ['workspace','reader','source','edition','case_id','account','contact','thread']) {
    must(token.test(m[k]),'IDENTITY')
  }
  must(['case_id','account','contact','thread'].every(k => c[k] === m[k]),'LINK')
  must(m.purpose === 'qualification' && m.access === 'allowed' && m.author === 'buyer','PERMISSION')
  must([m.first_cut,m.as_of,m.expires_at,m.occurred_at,m.received_at].every(iso) &&
    m.occurred_at <= m.received_at && m.received_at <= m.as_of && m.as_of < m.expires_at &&
    m.first_cut < m.as_of, 'CLOCK')
  must(/^[a-f0-9]{64}$/.test(m.sha256) && /^[A-Z]{3}$/.test(m.currency),'SOURCE')
  return {m,c}
}

export function extract(text, units) {
  const findings = [], issues = new Set()
  must(units.length > 0 && units.length <= 24 && units.every(x =>
    /^[a-z][a-z0-9_]{0,30}$/.test(x.field) && !['intent','sso','constructor','prototype'].includes(x.field) &&
    (x.field!=='seats' || ['seat','seats','license','licenses'].includes(x.unit)) &&
    (x.field!=='attendees' || ['attendees','participants'].includes(x.unit)) &&
    /^[a-z]{2,24}$/.test(x.unit)) && new Set(units.map(x=>x.unit)).size === units.length, 'UNITS')
  function offer(field,value,start,phrase,correction=false) {
    must(findings.length < 128, 'TOO_MANY_SIGNALS')
    const from = Buffer.byteLength(text.slice(0,start))
    const span = {start:from,end:from+Buffer.byteLength(phrase),sha256:sha(phrase)}
    const id = 'e-' + sha(JSON.stringify([field,value,span])).slice(0,24)
    const active = findings.filter(x=>x.field === field && !x.superseded)
    const row = {id,field,value,span,superseded:false}
    if (field !== 'intent' && active.length) {
      if (correction && active.length === 1) {
        row.replaces = active[0].id
        active[0].superseded = true
      } else if (active.some(x => x.value !== value)) issues.add('CONFLICT_' + field)
      else row.superseded = true
    }
    findings.push(row)
  }
  let quoted = 0
  // Byte offsets are into the untouched UTF-8 file including BOM, CRLF and multibyte characters.
  for (const line of text.matchAll(/[^\r\n]+/g)) {
    if (/^\s*(?:On .{1,220} wrote:|-{2,}\s*(?:Original Message|Forwarded message)|From:\s|--\s*$)/i.test(line[0])) {
      quoted++
      break
    }
    if (/^\s*>/.test(line[0])) { quoted++; continue }
    for (const sentence of line[0].matchAll(/[^.!?;]+/g)) {
      const raw = sentence[0], offset = line.index + sentence.index
      const stop = /\b(?:unsubscribe(?: me)?|opt[ -]?out|remove me|take me off|do not (?:email|contact|call|message|send)|don['’]?t (?:email|contact|call|message|send)|no more (?:emails?|calls?|messages?|outreach)|stop(?: (?:contacting|emailing|calling|sending|marketing))?)\b/i.exec(raw)
      if (stop) {
        const limited = /\b(?:marketing|newsletter|campaign|promotional)\b/i.test(raw) &&
          !/\b(?:contact|all|anything|anymore|ever|calls?|other)\b/i.test(raw)
        // The full clause provides the evidence for scope. Unclear restrictions are never cleared.
        offer('intent',limited?'stop_campaign':'stop_all',offset,raw)
        if (/\b(?:not|never|don['’]?t)\s+(?:unsubscribe|stop|remove|opt)\b/i.test(raw)) issues.add('CHECK_STOP_SCOPE')
      } else if (/\b(?:suppress|remove|leave me|no thanks|not interested|do not reach|take us off|cease)\b/i.test(raw)) {
        issues.add('CHECK_STOP_SCOPE')
      }
      const request = /\b(?:please (?:send|share|provide)(?: (?:us|me))?(?: a| the)?|need(?: a)?|request(?: a)?|could you send(?: a)?) (?:quote|pricing|proposal)\b/i.exec(raw)
      if (request) {
        if (/\b(?:not|no|don't|never|cancel)\b/i.test(raw.slice(0,request.index))) issues.add('NEGATED_REQUEST')
        else offer('intent','quote',offset+request.index,request[0])
      }
      if (/\b(?:SSO|single sign[ -]on)\b/i.test(raw)) {
        const neg = /\b(?:no SSO|SSO (?:is )?not (?:needed|required)|do not need SSO)\b/i.exec(raw)
        const yes = /\b(?:(?:need|require) SSO|SSO (?:is )?(?:needed|required))\b/i.exec(raw)
        const match = neg || yes
        if (!match || (neg && yes && !neg[0].includes(yes[0])) ||
            (!neg && /\b(?:not|never|don't|no)\b/i.test(raw))) issues.add('CHECK_SSO')
        else offer('sso',neg?'no':'yes',offset+match.index,match[0])
      }
      for (const {field,unit} of units) {
        const re = new RegExp('\\b([0-9]{1,7})\\s+' + unit + '\\b','gi')
        for (const hit of raw.matchAll(re)) {
          const before = raw.slice(0,hit.index)
          if (/\b(?:do not|don['’]?t|no longer|never)\s+(?:need|want|require|order|buy)\s*$/i.test(before)) {
            issues.add('NEGATED_' + field)
            continue
          }
          if (/\b(?:not|no|instead of|rather than)\s*$/i.test(before)) {
            if (!findings.some(x=>x.field === field && !x.superseded && x.value !== hit[1])) issues.add('NEGATED_' + field)
            continue
          }
          if (!/^[1-9]\d*$/.test(hit[1]) || +hit[1] > 1000000 ||
              /[-+$€£,~]\s*$|\b(?:or|between|about|around|approximately|up to|at least|under|over|maybe|estimate|from)\s*$|\d\s*(?:to|and|–|—)\s*$/i.test(before)
              || /^\s*(?:or|to)\s*\d/i.test(raw.slice(hit.index + hit[0].length))
              || /[0-9][.,][0-9]/.test(line[0])) {
            issues.add('UNCERTAIN_' + field)
            continue
          }
          offer(field,hit[1],offset+hit.index,hit[0],/\b(?:correction|actually|corrected|make that|change to|instead)\b/i.test(before))
        }
      }
    }
  }
  const active = findings.filter(x=>!x.superseded)
  const signals = active.filter(x=>x.field==='intent').map(x=>x.value)
  if (!signals.length) issues.add('NO_SUPPORTED_INTENT')
  return {findings,issues:[...issues].sort(),ignored_quote_sections:quoted}
}

function dispatch(m,c,selected,plans) {
  const facts = [], grants = []
  for (const item of selected) {
    if (!['seats','sso','attendees','intent'].includes(item.field)) continue
    const keys = {event_id:item.id,case_id:c.case_id,source:m.source,edition:m.edition}
    facts.push({...keys,account:c.account,contact:c.contact,thread:c.thread,occurred_at:m.occurred_at,
      received_at:m.received_at,field:item.field,value:item.value,base_rev:c[item.field+'_rev']??'',replaces:''})
    grants.push({...keys,reader:m.reader,purpose:m.purpose,access:m.access,expires_at:m.expires_at,author:m.author})
  }
  const files = {'plans.csv':plans, 'cases.csv':csv(columns['cases.csv'],[c]),
    'control.csv':csv(columns['control.csv'],[{...m,case_count:1,event_count:facts.length,
      plan_count:table(plans,'plans.csv').length}]),
    'register.csv':csv(columns['register.csv'],grants), 'events.csv':csv(columns['events.csv'],facts)}
  return review(readBatch(files))
}

export function analyze(folder,confirm) {
  const files = {}
  for (const name of names.slice(0,2)) files[name] = read(join(folder,name))
  const {m,c} = access(files)
  for (const name of names.slice(2)) files[name] = read(join(folder,name))
  must(files['message.txt'].hash===m.sha256,'SOURCE_DRIFT')
  const result = extract(files['message.txt'].text,table(files['fields.csv'].text,'fields.csv','field,unit'))
  const basis = sha(JSON.stringify(['reply-evidence/1',...names.map(n=>files[n].hash),result]))
  const active = result.findings.filter(x=>!x.superseded)
  const stops = active.map(x=>x.value)
  const stop = c.block==='all' || stops.includes('stop_all') ? 'all' :
    result.issues.includes('CHECK_STOP_SCOPE') || c.block==='unknown' ? 'unknown' :
    c.block==='marketing' || stops.includes('stop_campaign') ? 'marketing' : 'clear'
  let reviewer = null, at = null, confirmation_sha256 = null
  if (confirm) {
    const confirmation = read(confirm)
    const rows = table(confirmation.text,'confirmation.csv',decisionHeader)
    must(rows.length===active.length && active.length>0 && rows.every(row=>row.basis===basis &&
      row.reviewer===rows[0].reviewer && row.at===rows[0].at && token.test(row.reviewer) &&
      iso(row.at) && m.as_of<=row.at && row.at<m.expires_at),'CONFIRMATION')
    const decisions = new Map(rows.map(x=>[x.candidate,x.decision]))
    must(active.every(x=>decisions.has(x.id)) && rows.every(x=>['confirm','withhold'].includes(x.decision)),'CANDIDATES')
    if (rows.some(x=>x.decision!=='confirm')) result.issues.push('REVIEW_WITHHELD')
    reviewer=rows[0].reviewer
    at=rows[0].at
    confirmation_sha256=confirmation.hash
  } else result.issues.push('CONFIRMATION_REQUIRED')
  if (stop==='unknown') result.issues.push('VERIFY_RESTRICTION')
  const selected = result.issues.length ? [] : active
  const evaluated = selected.length ? dispatch(m,c,selected,files['plans.csv'].text) : null
  must(names.every(n=>read(join(folder,n)).hash===files[n].hash) &&
    (!confirm || read(confirm).hash===confirmation_sha256),'CHANGED_INPUT')
  const state = !evaluated || evaluated.rows[0].decision==='HOLD' || stop==='all' ? 'HOLD' : 'REVIEW'
  return {schema:'reply-evidence/1',state,basis,workspace:m.workspace,case_id:c.case_id,source:m.source,edition:m.edition,
    as_of:m.as_of,expires_at:m.expires_at,source_sha256:m.sha256,reviewer,at,confirmation_sha256,
    stop,send:false,write:false,authority:'none',external_actions:0,...result,
    confirmed:selected.map(x=>x.id),evaluation:evaluated,
    next_action:'Apply the strongest restriction in your authorized system. Review the cited bytes and decision.'}
}

function main() {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{
    confirm:{type:'string'},save:{type:'string'},brief:{type:'boolean'}}})
  must(positionals.length===1,'FOLDER')
  const result = analyze(positionals[0],values.confirm)
  if (values.save) {
    const dest=resolve(values.save)
    must(dest.endsWith('.json') && relative(ROOT,dest).startsWith('..'+sep) &&
      realpathSync(dirname(dest))===dirname(dest),'PRIVATE_DESTINATION')
    writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600})
  }
  if (values.brief) {
    console.log(result.state,'| Contact restriction',result.stop,'| Send disabled')
    console.log('Review basis',result.basis)
    for (const x of result.findings.filter(x=>!x.superseded))
      console.log(x.field,x.value,'at bytes',x.span.start,'to',x.span.end,'candidate',x.id)
    if (result.issues.length) console.log('Check',result.issues.join(', '))
    if (result.evaluation) console.log('Desk decision',result.evaluation.rows[0].decision)
  } else console.log(JSON.stringify(result,null,2))
  return result.state==='HOLD'?3:0
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try { process.exitCode=main() }
  catch {
    console.log(JSON.stringify({state:'UNVERIFIED',stop:'unknown',send:false,write:false,authority:'none',
      external_actions:0,reason:'Check local source permission, clock, identity, bytes and confirmation.'}))
    process.exitCode=4
  }
}
