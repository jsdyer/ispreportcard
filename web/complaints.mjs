// Match the exact workbook label for a related retail name. Never pool brands.
const labels = new Map([
  [577, ['Bell Canada']], [852, ['TELUS Communications Inc.']],
  [812, ['Rogers/Shaw','Rogers Communications']], [5645, ['TekSavvy Solutions Inc.']],
  [5769, ['Vidéotron','Vidéotron ltée/Videotron Ltd']], [11260, ['Eastlink']],
  [21949, ['Beanfield','Beanfield Metroconnect']]
]);
const ledger = 'https://coolcode.ca/ccts-ledger/';
const total = counts => Object.values(counts).reduce((a,b)=>a+b,0);

export function summarize(d, asn, place) {
  const [names, places, services] = d.dimensions;
  const matches = asn ? (labels.get(Number(asn)) || []).filter(name=>names.includes(name)) : [''];
  if (matches.length !== 1) return null;
  const ip = matches[0], region = places.indexOf(place), service = services.indexOf('Internet');
  if (region < 0 || service < 1) return null;
  const group = i => d.groups[['In-mandate',i,region,service].join(':')];
  const [references,counts] = group(names.indexOf(ip)) || [null,{}];
  const peers = group(0)?.[1] || {};
  const issues = total(counts), base = total(peers);
  const rows = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,4)
    .map(([id,n])=>({label:d.topics[id].join(' · '), n, share:n/issues,
      benchmark:base ? (peers[id] || 0)/base : null}));
  const params = new URLSearchParams({iy:d.year,ip,place,line:'Internet',scope:'In-mandate'});
  return {ip,references,issues,rows,url:ledger+'?'+params+'#issues'};
}

const $ = id => document.getElementById(id);
const num = n => n.toLocaleString('en-CA');
const pct = n => n>0 && n<0.001 ? '<0.1%' : (100*n).toFixed(1)+'%';
async function read(file) {
  const response = await fetch('/ccts-ledger/data/'+file,{referrerPolicy:'no-referrer'});
  if (!response.ok) throw Error('Edition unavailable');
  return response.json();
}

// Keep a link to the original public comparison, even when it was for another service.
export function pairLink(d,first,second,params) {
  if(!first || !second || String(first)===String(second) || String(d.year)!==params.get('iy')) return null;
  const place=params.get('place') || '', line=params.get('line') ?? 'Internet';
  const scope=params.get('scope') || 'In-mandate';
  if(!d.dimensions[2].includes(line) || !['In-mandate','Out-of-mandate'].includes(scope)) return null;
  const a=summarize(d,first,place),b=summarize(d,second,place);
  if(!a || !b || a.ip===b.ip) return null;
  const query=new URLSearchParams({iy:d.year,ip:a.ip,with:b.ip,place,line,scope});
  return {url:ledger+'?'+query+'#issues',label:[a.ip+' and '+b.ip,place||'All locations',line||'All services',scope,(d.year-1)+'–'+d.year].join(' · ')};
}

export function complaints(networks, initial, context) {
  const provider=$('brand'), year=$('edition'), place=$('region'), results=$('issue-list');
  const note=$('counts'), more=$('ledger'), credit=$('credit');
  for(const r of networks) provider.add(new Option(r.provider,String(r.asn)));
  let index, edition, serial=0, peer;
  const back=$('return-pair');
  function restorePair() {
    const d=cache.get(context.get('iy'));
    const pair=d && pairLink(d,context.get('asn'),context.get('peer'),context);
    back.hidden=!pair || !peer || String(peer.asn)!==context.get('peer');
    if(!back.hidden) {
      back.href=pair.url;
      back.textContent='Return to CCTS Ledger for '+pair.label;
    }
  }
  const cache = new Map();
  function clear(message) {
    results.replaceChildren();
    note.textContent=message;
    more.href=ledger+'#issues';
    more.textContent='Browse CCTS Ledger';
    credit.hidden=true;
  }
  function show() {
    if (!edition) return;
    clear('No single matching internet provider label in this edition. Check the workbook in CCTS Ledger.');
    const s=summarize(edition,provider.value,place.value);
    if (!s) return;
    more.href=s.url;
    more.textContent='See this selection and all topics in CCTS Ledger →';
    credit.hidden=false;
    const who=s.ip || 'All CCTS providers', where=place.value || 'all locations';
    note.textContent=who+' · '+where+' · '+(s.issues ?
      num(s.issues)+' internet issues across '+num(s.references)+' distinct complaint references.' :
      'No matching issue rows in this workbook.');
    for (const row of s.rows) {
      const item=document.createElement('li'), bar=document.createElement('span'), count=document.createElement('strong');
      count.textContent=num(row.n)+' · '+pct(row.share);
      item.append(row.label,count);
      bar.className='issue-bar';
      bar.style.setProperty('--share',100*row.share+'%');
      item.append(bar);
      if (s.ip && row.benchmark!==null) {
        const small=document.createElement('small');
        small.textContent=pct(row.benchmark)+' across all providers';
        item.append(small);
      }
      results.append(item);
    }
  }
  async function load() {
    const token=++serial, y=year.value;
    edition=null;
    place.disabled=true;
    clear('Opening CCTS internet issues…');
    try {
      const d=cache.get(y) || await read('summary-'+y+'.json?v='+encodeURIComponent(index.retrieved));
      if (token!==serial) return;
      if (String(d.year)!==y || d.attribution!==index.attribution || d.licenseUrl!==index.licenseUrl ||
          !d.licenseUrl.startsWith('https://www.ccts-cprst.ca/')) throw Error('Edition mismatch');
      cache.set(y,d);
      const old=token===1 && y===context.get('iy') ? context.get('place') : place.value;
      restorePair();
      const locations=d.dimensions[1].filter(v=>v && !['NULL','N/A'].includes(v)).sort();
      place.replaceChildren(new Option('All locations',''),...locations.map(v=>new Option(v,v)));
      if (locations.includes(old)) place.value=old;
      place.disabled=false;
      credit.href=d.licenseUrl;
      credit.textContent=d.attribution;
      edition=d;
      show();
    } catch {
      if (token===serial) clear('This year could not be opened. Try another year or open CCTS Ledger.');
    }
  }
  async function start() {
    try {
      index=await read('index.json');
      for(const e of [...index.editions].reverse()) {
        if(Number.isInteger(e.year)) year.add(new Option(e.start+' to '+e.end,String(e.year)));
      }
      if (!year.value) throw Error('No editions');
      if([...year.options].some(o=>o.value===context.get('iy'))) year.value=context.get('iy');
      $('issue-controls').hidden=false;
      await load();
    } catch { clear('Complaint figures are unavailable here. You can still compare the networks above.'); }
  }
  provider.onchange=place.onchange=show;
  year.onchange=load;
  function select(network,other) {
    peer=network && String(network.asn)===context.get('asn') ? other : null;
    restorePair();
    provider.value=network ? String(network.asn) : '';
    show();
  }
  select(initial);
  if (!context.get('peer') && 'IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();start();}
    },{rootMargin:'300px'});
    observer.observe($('complaints'));
  } else start();
  return select;
}
