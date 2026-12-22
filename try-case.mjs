// Re-evaluate the same buyer after a correction, a missing permission and a restored fixture.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {inputs,readBatch,review,fieldCSV} from './engine.mjs'

const raw = Object.fromEntries(inputs.map(n=>[n,readFileSync(new URL('example/'+n,import.meta.url),'utf8')]))
const book = readBatch(raw)
const pick = (result,id='Q-101') => result.rows.find(r=>r.case_id===id)
const early = pick(review(book,book.m.first_cut))
const current = review(book)
const late = pick(current)
const numbers = [early,late].map(row=>({
  seats:Number(row.fields.find(x=>x.field==='seats').value),
  signOn:row.fields.find(x=>x.field==='sso').value,
  offer:row.comparison.choices[0], monthlyCents:row.comparison.monthly_minor,
  stop:row.stop
}))
assert.deepEqual(numbers.map(x=>x.seats),[41,9])
assert.deepEqual(numbers.map(x=>x.monthlyCents),[42000,15900])
assert(numbers.every(x=>x.signOn==='yes' && x.stop==='marketing'))
assert.equal(pick(current,'Q-109').stop,'marketing')
assert.equal(current.actions,0)
const suspended = readBatch({...raw,'register.csv':raw['register.csv'].replace(
  'M101-5,v1,desk,qualification,allowed','M101-5,v1,desk,qualification,revoked')})
for (const cut of [book.m.first_cut,book.m.as_of]) {
  const denied = review(suspended,cut)
  assert.equal(pick(denied).decision,'HOLD')
  assert.equal(pick(denied).events.length,0)
  assert.equal(pick(denied,'Q-109').decision,'HOLD')
  assert(!fieldCSV(denied).includes('M101-'))
}
assert.deepEqual(pick(review(readBatch(raw))),late)
const fixed = {...raw,'events.csv':raw['events.csv'].replace(',seats,32,,S1',',attendees,32,,')}
assert.equal(pick(review(readBatch(fixed)),'Q-113').decision,'ROUTE')
const facts = {unit:'USD cents per month', numbers, summary:current.summary,
  withdrawn:'HOLD', repaired:late.decision, attendees:'ROUTE', effectCount:current.actions}
console.log(process.argv.includes('--json') ? JSON.stringify(facts) : [
  'Q-101 at 09:15 · 41 seats with SSO · Scale at $420 per month.',
  'Q-101 at 10:00 · 9 seats with SSO · Team at $159 per month.',
  'The marketing stop survives both cuts and the billing thread.',
  'Revoked source · both threads held. Original fixture restored · review resumes.',
  'Q-113 · routing only if the stated quantity describes attendees.',
  'No contact, enrollment or CRM change.'
].join('\n'))
