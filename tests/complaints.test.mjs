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

import {pairLink} from '../web/complaints.mjs';
test('a return link needs an exact pair, matching edition and known public filters',()=>{
  const sample=structuredClone(d);
  sample.dimensions[0].push('TELUS Communications Inc.');
  sample.dimensions[2].push('Wireless');
  const query=new URLSearchParams({iy:2025,place:'British Columbia',line:'Wireless',private:'no'});
  const url=new URL(pairLink(sample,852,812,query).url);
  assert.equal(url.searchParams.get('ip'),'TELUS Communications Inc.');
  assert.equal(url.searchParams.get('with'),'Rogers/Shaw');
  assert.equal(url.searchParams.get('line'),'Wireless');
  assert.equal(url.searchParams.has('private'),false);
  assert.equal(pairLink(sample,852,852,query),null);
  assert.equal(pairLink(sample,852,577,query),null);
  for(const key of ['iy','line','place','scope']){
    const invalid=new URLSearchParams(query);
    invalid.set(key,'unknown');
    assert.equal(pairLink(sample,852,812,invalid),null);
  }
});
