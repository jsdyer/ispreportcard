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

export function complaints(networks, initial) {
  const provider=$('brand'), year=$('edition'), place=$('region'), results=$('issue-list');
  const note=$('counts'), more=$('ledger'), credit=$('credit');
  for(const r of networks) provider.add(new Option(r.provider,String(r.asn)));
  let index, edition, serial=0;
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
        small.textContent=pct(row.benchmark)+' across all providers in the same area, including '+s.ip;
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
      const old=place.value;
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
      $('issue-controls').hidden=false;
      await load();
    } catch { clear('Complaint figures are unavailable here. You can still compare the networks above.'); }
  }
  provider.onchange=place.onchange=show;
  year.onchange=load;
  function select(network) {
    provider.value=network ? String(network.asn) : '';
    show();
  }
  select(initial);
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();start();}
    },{rootMargin:'300px'});
    observer.observe($('complaints'));
  } else start();
  return select;
}
