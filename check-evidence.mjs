import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {analyze,extract} from './reply-evidence.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const sample=join(root,'example/reply')
const confirm=join(root,'example/confirmation.csv')
const draft=analyze(sample)
assert.equal(draft.stop,'marketing')
assert.equal(draft.state,'HOLD')
assert.equal(draft.evaluation,null)
const result=analyze(sample,confirm)
const row=result.evaluation.rows[0]
assert.equal(result.ignored_quote_sections,1)
assert.equal(result.state,'REVIEW')
assert.equal(row.fields.find(x=>x.field==='seats').value,'14')
assert.equal(row.stop,'marketing')
assert.equal(row.send,false)
assert.equal(row.write,false)
assert(!result.confirmed.includes(result.findings.find(x=>x.value==='41').id))
assert(result.findings.some(x=>x.field==='locations' && x.value==='2'))
const parse=text=>extract(text,[{field:'seats',unit:'seats'}])
for(const phrase of ['14 seats or 41 seats','14 seats. 41 seats','between 15 and 23 seats',
  'up to 14 seats','about 80 seats','we do not need 50 seats','1,000 seats','2.5 seats','no seats or 30 seats']) {
  const d=parse('Please send a quote. '+phrase+'. Unsubscribe.')
  assert(d.issues.length,phrase)
  assert(d.findings.some(x=>x.value==='stop_all'))
}
const text='Thanks ☕\r\nPlease send a quote for 19 seats.\r\n> 84 seats\r\nOn Tuesday, Pat wrote:\r\n50 seats'
const values=parse(text).findings.filter(x=>x.field==='seats')
assert.equal(values.length,1)
assert.equal(Buffer.from(text).subarray(values[0].span.start,values[0].span.end).toString(),'19 seats')
assert(parse('Please send a quote. Do not unsubscribe me.').issues.includes('CHECK_STOP_SCOPE'))
const temp=mkdtempSync(join(tmpdir(),'reply-'))
try {
  const files=join(temp,'sample')
  cpSync(sample,files,{recursive:true})
  const changed=join(temp,'review.csv')
  writeFileSync(changed,readFileSync(confirm,'utf8').replace(',confirm',',withhold'))
  const withheld=analyze(files,changed)
  assert.equal(withheld.evaluation,null)
  assert.equal(withheld.stop,'marketing')
  const file=join(files,'message.txt')
  writeFileSync(file,readFileSync(file,'utf8').replace('14 seats','31 seats'))
  assert.throws(()=>analyze(files,confirm),/SOURCE_DRIFT/)
  const access=join(files,'source.csv')
  writeFileSync(access,readFileSync(access,'utf8').replace('allowed','revoked'))
  assert.throws(()=>analyze(files,confirm),/PERMISSION/)
} finally {
  rmSync(temp,{force:true,recursive:true})
}
console.log('Passed byte spans, corrections, conflicting quantities, suppression, grants and confirmation replay.')
