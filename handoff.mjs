// Run a decision on a bounded snapshot of local files. No services or telemetry.
import {closeSync,existsSync,fstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,readSync,realpathSync,
        rmdirSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=dirname(fileURLToPath(import.meta.url))
const workflow="reply-desk"
const files={
    "cases.csv": "example/cases.csv",
    "events.csv": "example/events.csv",
    "control.csv": "example/control.csv",
    "plans.csv": "example/plans.csv",
    "register.csv": "example/register.csv"
}
const defaults={}
const manifest=JSON.parse(readFileSync(join(root,'workflow.json'),'utf8'))
const codes={REVIEW:0,HOLD:3,INVALID:2,UNVERIFIED:4}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
class Stop extends Error {}
const check=(value,reason)=>{if(!value)throw new Stop(reason)}
const say=object=>console.log(JSON.stringify(object,null,2))

function capture(path,example){
  const origin=resolve(path)
  check(existsSync(origin)&&realpathSync(origin)===origin&&statSync(origin).isDirectory(),'CHECK_FOLDER')
  const result={}
  let total=0
  for(const [target,sample] of Object.entries(files)){
    const file=join(origin,example?sample:target)
    check(existsSync(file)&&realpathSync(file)===file&&statSync(file).isFile(),'MISSING_OR_LINKED_FILE')
    const fd=openSync(file,'r')
    try{
      const {size}=fstatSync(fd)
      total+=size
      check(size>0&&size<=8388608&&total<=33554432,'CHECK_FILE_SIZE')
      const buf=Buffer.alloc(size+1)
      const n=readSync(fd,buf,0,buf.length,0)
      check(n===size,'INPUT_CHANGED')
      result[target]=buf.subarray(0,n)
    }finally{closeSync(fd)}
  }
  return result
}
function make(folder,inputs){
  for(const [name,buf] of Object.entries(inputs)){
    check(!name.includes('/')&&!name.includes('\\')&&name!=='.'&&name!=='..','CONTRACT')
    writeFileSync(join(folder,name),buf,{flag:'wx',mode:0o600})
  }
}
function run(args,allowed=[0,3]){
  const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>!/^NODE_(PATH|OPTIONS)$/i.test(name)))
  const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:['ignore','pipe','pipe'],encoding:'utf8',
                                         timeout:120000,maxBuffer:32*1024*1024})
  check(!r.error&&allowed.includes(r.status),'ENGINE_INPUT')
  const data=JSON.parse(r.stdout)
  check(data.authority==='none'&&!(data.external_actions||data.actions),'REVIEW_ONLY')
  return data
}

function evaluate(d){
  const {summary:s,rows}=run(['run.mjs','review',d],[0])
  check(s.cases===rows.length&&s.HOLD+s.REVIEW+s.ROUTE===s.cases,'SCOPE_UNPROVEN')
  const held=s.HOLD>0||s.uncertain>0||s.stop_contacts>0
  return {state:held?'HOLD':'REVIEW',facts:{threads:s.cases,held:s.HOLD,proposals:s.REVIEW,route:s.ROUTE,
      known_stop_cases:s.stop_cases,known_stop_contacts:s.stop_contacts,
    exact_stop_contacts:s.uncertain?null:s.stop_contacts,stop_coverage:s.uncertain?'INCOMPLETE':'COVERED',
    overdue:s.late,mixed:s.mixed,
      uncertain:s.uncertain,pending_changes:s.pending_changes},
    next:s.uncertain?'Enforce known stops. Keep uncertain threads on hold and reconcile the missing contact evidence.':
    s.stop_contacts?'Have the channel owner confirm suppression for each distinct contact before a follow-up.':
    held?'Resolve held threads before treating a field proposal as supported.':
    'Inspect the proposed fields and assignment evidence with the CRM owner.'}
}

function save(path,receipt){
  const file=resolve(path),name=relative(root,file)
  check((name.startsWith('..'+sep)||isAbsolute(name))&&file.endsWith('.json')&&
        realpathSync(dirname(file))===dirname(file),'NEW_PRIVATE_JSON_REQUIRED')
  writeFileSync(file,JSON.stringify(receipt,null,2)+'\n',{flag:'wx',mode:0o600})
}

function brief(out){
  const lines=[out.state + '  ' + out.owner + (out.mode === 'example' ? '  /  Fictional example' : '')]
  const f=out.facts
  if(f && Object.keys(f).length && ['REVIEW','HOLD'].includes(out.state)){
    lines.push(f.held + ' of ' + f.threads + ' threads need review. ' + f.overdue + ' are past due.')
    lines.push(f.known_stop_contacts + ' known contacts need a stop. ' + f.uncertain + ' threads still have uncertain evidence.')
    lines.push(f.pending_changes + ' changes await verification. Stop coverage is ' + f.stop_coverage.toLowerCase() + '.')
  }
  lines.push(out.next)
  return lines.join('\n')
}

function main(args){
  const human=args.includes('--brief')
  if(human)args=args.filter(x=>x!=='--brief')
  if(args[0]==='--describe'&&args.length===1)return say(manifest)
  if(args[0]==='--help'&&args.length===1)return console.log(manifest.commands.join('\n'))
  let target
  const out={schema:'revenue-decision/1',workflow,edition:manifest.version,
    mode:args[0]==='--folder'?'supplied':'example',authority:'none',external_actions:0,
    owner:manifest.reviewer,checked:[],unchecked:manifest.not_checked,facts:{}}
  try{
    const [option,...rest]=args
    const folder=option==='--folder'
    const init=option==='--init'
    check(folder||init||option==='--example','CHOOSE_ONE_MODE')
    if(folder||init)check(rest.length>0&&rest[0]&&!rest[0].startsWith('--'),'CHECK_FOLDER')
    const location=folder||init?resolve(rest.shift()):root
    const index=rest.indexOf('--save')
    if(index!==-1){
      check(!init&&rest[index+1]&&!rest[index+1].startsWith('--'),'NEW_PRIVATE_JSON_REQUIRED')
      target=rest[index+1]
      rest.splice(index,2)
    }
    const params={...defaults}
    if(folder)for(const k of Object.keys(defaults)){
      const index=rest.indexOf('--'+k)
      check(index!==-1&&rest[index+1]&&!rest[index+1].startsWith('--'),'CONTROL_REQUIRED')
      params[k]=rest[index+1];rest.splice(index,2)
    }
    check(!rest.length,'UNEXPECTED_ARGUMENTS')
    const inputs=capture(folder?location:root,!folder)
    if(init){
      const path=relative(root,location)
      check((path.startsWith('..'+sep)||isAbsolute(path))&&!existsSync(location)&&
             realpathSync(dirname(location))===dirname(location),'NEW_PRIVATE_FOLDER_REQUIRED')
      mkdirSync(location,{mode:0o700})
      make(location,inputs)
      return say({state:'COPIED',fictional:true,files:Object.keys(files).sort()})
    }
    const temp=mkdtempSync(join(tmpdir(),'revenue-review-'))
    try{
      make(temp,inputs)
      const verdict=evaluate(temp,params)
      check(['HOLD','REVIEW'].includes(verdict.state),'UNKNOWN_RESULT')
      const fingerprint=x=>hash(JSON.stringify([workflow,manifest.version,params,
            Object.keys(x).sort().map(k=>[k,hash(x[k])])]))
      const id=fingerprint(inputs)
      check(fingerprint(capture(location,!folder))===id,'INPUT_CHANGED')
      Object.assign(out,verdict,{input_sha256:id,checked:manifest.checks})
    }finally{
      for(const name of Object.keys(files)){
        const file=join(temp,name)
        if(existsSync(file))unlinkSync(file)
      }
      rmdirSync(temp)
    }
  }catch(error){
    const reason=error instanceof Stop?error.message:'CHECK_LOCAL_INPUT'
    Object.assign(out,{state:['INPUT_CHANGED','MISSING_OR_LINKED_FILE','SCOPE_UNPROVEN'].includes(reason)
      ?'UNVERIFIED':'INVALID',reason,next:manifest.recovery,checked:[],facts:{}})
    delete out.input_sha256
  }
  if(target)try{ save(target,out) }catch{
    console.error('No usable receipt saved. Choose a new private .json file outside the project.')
    process.exitCode=2
    return
  }
  if(human)console.log(brief(out))
  else say(out)
  process.exitCode=codes[out.state]
}
main(process.argv.slice(2))
