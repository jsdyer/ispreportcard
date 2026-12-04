import test from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from '../web/complaints.mjs';

const d={year:2025,dimensions:[['','Rogers/Shaw'],['','British Columbia'],['','Internet']],
  topics:['A','B','C','D','E'].map(x=>['Billing',x]),
  groups:{'In-mandate:1:0:1':[8,{0:6,1:1,2:1,3:1,4:1}],
    'In-mandate:0:0:1':[23,{0:10,1:30}]}};
test('shares include the hidden fifth topic and use the same service for peers',()=>{
  const s=summarize(d,812,'');
  assert.equal(s.rows.length,4);
  assert.equal(s.rows[0].share,.6);
  assert.equal(s.rows[0].benchmark,.25);
  assert.equal(s.references,8);
  assert.equal(new URL(s.url).searchParams.get('ip'),'Rogers/Shaw');
  assert.equal(new URL(s.url).hash,'#issues');
  assert.equal(summarize(d,'','').issues,40);
});
test('unknown brands and missing regions never inherit broader totals',()=>{
  assert.equal(summarize(d,577,''),null);
  assert.equal(summarize(d,812,'Ontario'),null);
  const s=summarize(d,812,'British Columbia');
  assert.equal(s.references,null);
  assert.deepEqual(s.rows,[]);
});
test('historical names follow the workbook and ambiguous matches are omitted',()=>{
  const old=structuredClone(d);
  old.dimensions[0][1]='Rogers Communications';
  assert.equal(summarize(old,812,'').ip,'Rogers Communications');
  old.dimensions[0].push('Rogers/Shaw');
  assert.equal(summarize(old,812,''),null);
});
