/* Titan Codes browser cloud utilities. GPL-2.0-or-later. */
(function(){
  'use strict';const root=document.querySelector('.tcdt-cloud');if(!root)return;
  const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];let worker=null,timer=null,result=null,generation=0;
  function status(text,error=false){$('[data-status]').textContent=text;$('[data-status]').classList.toggle('tcdt-error',error);}
  function stop(){if(worker)worker.terminate();worker=null;clearTimeout(timer);root.removeAttribute('aria-busy');$$('[data-work]').forEach(e=>e.disabled=false);$('[data-action="cancel"]').hidden=true;}
  function invalidate(){generation++;stop();result=null;$('[data-results]').hidden=true;$$('[data-table]').forEach(e=>e.replaceChildren());$('[data-summary]').textContent='';if($('[data-include-values]'))$('[data-include-values]').checked=false;}
  function run(payload){stop();invalidate();status('Processing locally…');root.setAttribute('aria-busy','true');$$('[data-work]').forEach(e=>e.disabled=true);$('[data-action="cancel"]').hidden=false;
    try{worker=new Worker(root.dataset.worker);const active=worker;timer=setTimeout(()=>{if(worker===active){stop();status('Processing timed out. Try a smaller input or simpler schedule.',true);}},15000);
      worker.onmessage=event=>{if(active!==worker)return;stop();const r=event.data;if(!r.ok){status(r.error,true);return;}result=r.result;render();};worker.onerror=()=>{if(active!==worker)return;stop();status('Local processing could not finish. Reload or try a smaller input.',true);};worker.postMessage(payload);
    }catch(_){stop();status('A local worker could not start. Use a current browser.',true);}}
  const textCell=text=>{const td=document.createElement('td');td.textContent=text;return td;};
  function valueCell(entry){const td=document.createElement('td'),state=document.createElement('span');if(!entry.known||entry.state==='unset'){state.textContent=entry.state==='unset'?'Unset / removed':'Unknown';td.append(state);return td;}
    state.textContent='••••••';const b=document.createElement('button');b.type='button';b.className='tcdt-btn tcdt-btn-quiet';b.textContent='Reveal';b.setAttribute('aria-label','Reveal value');let shown=false;b.addEventListener('click',()=>{shown=!shown;state.textContent=shown?(entry.value===''?'(empty string)':entry.value):'••••••';b.textContent=shown?'Hide':'Reveal';b.setAttribute('aria-label',shown?'Hide value':'Reveal value');});td.append(state,document.createTextNode(' '),b);return td;}
  function table(target,headers,rows,make){target.replaceChildren();const caption=document.createElement('caption');caption.textContent=rows.length+' entries · showing '+Math.min(rows.length,100)+'. Download contains all entries.';const tr=document.createElement('tr');headers.forEach(h=>{const th=document.createElement('th');th.scope='col';th.textContent=h;tr.append(th);});target.append(caption,tr);rows.slice(0,100).forEach(row=>{const line=document.createElement('tr');make(row).forEach(c=>line.append(c));target.append(line);});}
  function render(){
    $('[data-results]').hidden=false;
    if(root.dataset.kind==='docker'){
      $('[data-summary]').textContent=(result.incomplete?'Incomplete configuration. ':'')+result.assumption+'. '+result.warnings.join(' ');
      table($('[data-table="sources"]'),['Variable','Value','State','Supplied source'],result.sources,r=>[textCell(r.name),valueCell(r),textCell(r.state),textCell(r.source)]);
      table($('[data-table="interpolation"]'),['Configuration field','Simulated value','Variable sources'],result.interpolation,r=>[textCell(r.path),valueCell(r),textCell(r.references.map(e=>e.variable+' → '+e.source+' ('+e.state+')').join('; ')||'Literal dollar escape')]);
      table($('[data-table="containers"]'),['Service / variable','Declared value','Winning source','Overridden sources'],result.containers,r=>[textCell(r.service+' / '+r.name),valueCell(r),textCell(r.source+(r.incomplete?' · incomplete':'')),textCell(r.overridden.map(e=>e.source).join(' → ')||'None among supplied sources')]);
      status('Analysis finished locally. Values remain masked until individually revealed.');
    }else{
      $('[data-summary]').textContent=result.description+' '+result.note+' '+result.policy;
      table($('[data-table="runs"]'),['Local date and time','Timezone / offset','UTC instant'],result.runs,r=>[textCell(r.local),textCell(r.zone+' / '+r.offset),textCell(r.utc)]);
      $('[data-reference-result]').textContent='Reference: '+result.reference+' · Search ends: '+result.horizon;status('Schedule preview calculated locally. No job was installed or executed.');
    }
  }
  function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  function maskedReport(){const include=$('[data-include-values]').checked;const clean=e=>{const o={...e};if(!include)delete o.value;if(o.overridden)o.overridden=o.overridden.map(clean);return o;};return {...result,sources:result.sources.map(clean),interpolation:result.interpolation.map(clean),containers:result.containers.map(clean),valuesIncluded:include};}
  function addFile(){if($$('[data-envfile]').length>=20){status('At most 20 env_file inputs are supported.',true);return;}invalidate();const block=document.createElement('section');block.dataset.envfile='';block.className='tcdt-envfile';const pathLabel=document.createElement('label');pathLabel.textContent='Referenced env_file path';const path=document.createElement('input');path.type='text';path.placeholder='./app.env';path.dataset.field='';path.dataset.envpath='';pathLabel.append(path);const textLabel=document.createElement('label');textLabel.textContent='File contents';const text=document.createElement('textarea');text.rows=5;text.spellcheck=false;text.dataset.field='';text.dataset.envtext='';textLabel.append(text);const fileLabel=document.createElement('label');fileLabel.textContent='Read a local env_file';const file=document.createElement('input');file.type='file';file.dataset.fileTarget='env';file.accept='.env,.txt';fileLabel.append(file);const remove=document.createElement('button');remove.type='button';remove.className='tcdt-btn';remove.textContent='Remove file';remove.addEventListener('click',()=>{invalidate();block.remove();status('File input removed. Analyze again.');});block.append(pathLabel,fileLabel,textLabel,remove);$('[data-files]').append(block);return block;}
  function dockerPayload(){return {compose:$('[data-compose]').value,dotenv:$('[data-dotenv]').value,shell:$('[data-shell]').value,assumeEmpty:$('[data-assume-empty]').checked,files:$$('[data-envfile]').map(e=>({path:e.querySelector('[data-envpath]').value,text:e.querySelector('[data-envtext]').value}))};}
  const sampleCompose='services:\n  app:\n    image: "example/app:${TAG:-latest}"\n    env_file: ./app.env\n    environment:\n      APP_MODE: "${MODE:-development}"\n      API_TOKEN: "${API_TOKEN}"\n      PORT: "${PORT:-8080}"\n      LITERAL: "$$HOME"\n';
  function setUTCReference(){$('[data-reference]').value=new Date().toISOString().slice(0,19);}
  if(root.dataset.kind==='cron'){
    const zone=$('[data-zone]');const zones=new Set(['UTC','Asia/Kolkata','America/New_York','Europe/London',...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):[])]);[...zones].sort().forEach(z=>{const o=document.createElement('option');o.value=z;o.textContent=z;zone.append(o);});zone.value='UTC';setUTCReference();
    const ranges=[['*','*/5','*/10','*/15','*/30',...Array.from({length:60},(_,i)=>String(i))],['*',...Array.from({length:24},(_,i)=>String(i))],['*',...Array.from({length:31},(_,i)=>String(i+1))],['*',...Array.from({length:12},(_,i)=>String(i+1))],['*','1-5',...Array.from({length:7},(_,i)=>String(i))]];
    $$('[data-cron-field]').forEach((select,i)=>{ranges[i].forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v==='*'?'Every':v;select.append(o);});select.addEventListener('change',()=>{$('[data-expression]').value=$$('[data-cron-field]').map(e=>e.value).join(' ');invalidate();status('Schedule changed. Calculate to update results.');});});
    function sync(){const fields=$('[data-expression]').value.trim().split(/\s+/);if(fields.length!==5)return;$$('[data-cron-field]').forEach((s,i)=>{if(![...s.options].some(o=>o.value===fields[i])){const o=document.createElement('option');o.value=fields[i];o.textContent=fields[i]+' (custom)';s.append(o);}s.value=fields[i];});}sync();$('[data-expression]').addEventListener('input',sync);
    $('[data-preset]').addEventListener('change',()=>{if($('[data-preset]').value){$('[data-expression]').value=$('[data-preset]').value;sync();invalidate();status('Preset selected. Calculate to preview.');}});
  }
  root.addEventListener('input',e=>{if(e.target.matches('[data-field]')){invalidate();status('Input changed. Run again to update results.');}});
  root.addEventListener('change',async e=>{
    if(e.target.matches('[data-field]')){invalidate();status('Settings changed. Run again.');}
    if(!e.target.matches('[data-file-target]'))return;const f=e.target.files[0];if(!f)return;invalidate();const token=generation;
    if(f.size>1024*1024){status('File exceeds 1 MiB.',true);return;}
    try{const text=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());if(token!==generation)return;const target=e.target.dataset.fileTarget==='env'?e.target.closest('[data-envfile]').querySelector('[data-envtext]'):$(e.target.dataset.fileTarget);target.value=text;status('File read locally. Analyze to continue.');}catch(_){status('Could not read file. Use UTF-8 text.',true);}
  });
  root.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
    if(action==='cancel'){stop();status('Cancelled. Inputs remain available; Clear removes them.');}
    else if(action==='analyze')run(dockerPayload());
    else if(action==='calculate')run({expression:$('[data-expression]').value,zone:$('[data-zone]').value,reference:$('[data-reference]').value+'Z'});
    else if(action==='add-file')addFile();
    else if(action==='download'&&result){download(root.dataset.kind==='docker'?maskedReport():result,root.dataset.kind==='docker'?'titan-codes-environment-report.json':'titan-codes-cron-schedule.json');status('Local report download prepared.');}
    else if(action==='copy'){try{await navigator.clipboard.writeText($('[data-expression]').value);status('Expression copied.');}catch(_){status('Copy unavailable. Select the expression and copy manually.',true);}}
    else if(action==='now'){setUTCReference();invalidate();status('Reference set to now (UTC).');}
    else if(action==='local-zone'){const z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(![...$('[data-zone]').options].some(o=>o.value===z)){const o=document.createElement('option');o.value=z;o.textContent=z;$('[data-zone]').append(o);}$('[data-zone]').value=z;invalidate();status('Detected timezone selected.');}
    else if(action==='sample'){invalidate();$('[data-compose]').value=sampleCompose;$('[data-dotenv]').value='TAG=1.0\nMODE=staging\nAPI_TOKEN=example-only-token\n';$('[data-shell]').value='MODE=production\n';$('[data-assume-empty]').checked=true;$('[data-files]').replaceChildren();const file=addFile();file.querySelector('[data-envpath]').value='./app.env';file.querySelector('[data-envtext]').value='APP_MODE=file-default\nPORT=3000\n';status('Fake sample loaded. Analyze to see precedence.');}
    else if(action==='clear'){invalidate();$$('textarea,input[type=text],input[type=file]').forEach(el=>el.value='');if($('[data-files]')){$('[data-files]').replaceChildren();$('[data-assume-empty]').checked=false;}if(root.dataset.kind==='cron'){$('[data-expression]').value='0 9 * * 1-5';$('[data-expression]').dispatchEvent(new Event('input',{bubbles:true}));setUTCReference();}status('Cleared. No input history is stored.');}
  });
  addEventListener('pagehide',()=>{invalidate();$$('textarea,input[type=text],input[type=file]').forEach(e=>e.value='');if($('[data-files]'))$('[data-files]').replaceChildren();});
})();
