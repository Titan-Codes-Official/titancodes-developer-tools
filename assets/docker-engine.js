/* Titan Codes Docker environment simulation. GPL-2.0-or-later. */
(function(scope){
  'use strict';
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), dict=()=>Object.create(null);
  class InputError extends Error{}
  function analyze(p){
    const files=p.files||[];
    if(files.length>20)throw new InputError('At most 20 env_file inputs are supported.');
    if(new TextEncoder().encode([p.compose||'',p.dotenv||'',p.shell||'',...files.map(f=>(f.path||'')+(f.text||''))].join('')).length>1024*1024)throw new InputError('Total supplied text exceeds 1 MiB.');
    const warnings=new Set(), interpolation=[], sources=[], budget={operations:0,entries:0};
    const absent=()=>({value:'',known:!!p.assumeEmpty,state:p.assumeEmpty?'unset':'unknown',source:p.assumeEmpty?'assumed unset':'unsupplied shell context'});
    const shell=dict(), environment=dict();
    function tick(){if(++budget.operations>50000)throw new InputError('Input exceeds the bounded analysis complexity. Split it into smaller configurations.');}
    function interpolate(text,lookup,depth=0){
      if(depth>20)throw new InputError('Interpolation exceeds 20 nesting levels.');
      let value='',known=true;const refs=[];
      for(let i=0;i<text.length;){
        tick();if(text[i]!=='$'){const end=text.indexOf('$',i);value+=text.slice(i,end<0?text.length:end);i=end<0?text.length:end;continue;}
        if(text[i+1]==='$'){value+='$';i+=2;continue;}
        let name,op='',word='',end;
        if(text[i+1]==='{'){
          let level=1,j=i+2;for(;j<text.length;j++){if(text[j]==='$'&&text[j+1]==='{'){level++;j++;}else if(text[j]==='}'&&!--level)break;}
          if(level)throw new InputError('Unclosed variable expression.');
          const body=text.slice(i+2,j),m=body.match(/^([_a-zA-Z][_a-zA-Z0-9]*)(:?[-+?])?([\s\S]*)$/);
          if(!m||(!m[2]&&m[3]))throw new InputError('Unsupported variable expression. Use Compose substitution, default, required or alternative operators.');
          name=m[1];op=m[2]||'';word=m[3];end=j+1;
        }else{
          const m=text.slice(i+1).match(/^[_a-zA-Z][_a-zA-Z0-9]*/);if(!m){value+='$';i++;continue;}name=m[0];end=i+1+name.length;
        }
        const entry=lookup(name);refs.push({variable:name,source:entry.source,state:entry.state});
        const set=entry.state!=='unset'&&entry.state!=='unknown',nonempty=set&&entry.value!=='';
        if(!entry.known){known=false;}
        else if(op===':-'||op==='-'){
          if(op===':-'?!nonempty:!set){const sub=interpolate(word,lookup,depth+1);value+=sub.value;known=known&&sub.known;refs.push(...sub.refs);}else value+=entry.value;
        }else if(op===':+'||op==='+'){
          if(op===':+'?nonempty:set){const sub=interpolate(word,lookup,depth+1);value+=sub.value;known=known&&sub.known;refs.push(...sub.refs);}
        }else if(op===':?'||op==='?'){
          if(op===':?'?!nonempty:!set)throw new InputError('A required variable is unset or empty. Check required-variable expressions. Custom error text is withheld to protect values.');
          value+=entry.value;
        }else{value+=entry.value;if(!set)warnings.add('An unresolved variable was substituted with an empty value under the explicit unset assumption.');}
        i=end;
      }
      return {value,known,refs};
    }
    function parseEnv(text,label,lookup,{literal=false,raw=false}={}){
      const result=dict(),lines=String(text).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').split('\n');
      for(let i=0;i<lines.length;i++){
        tick();let line=lines[i].trim();if(!line||line.startsWith('#'))continue;line=line.replace(/^export\s+/,'');
        const m=line.match(/^([_a-zA-Z][_a-zA-Z0-9]*)(?:\s*=\s*([\s\S]*))?$/);if(!m)throw new InputError('Invalid environment assignment in '+label+' at line '+(i+1)+'. Values are withheld.');
        if(++budget.entries>2000)throw new InputError('At most 2,000 supplied environment entries are supported.');
        const key=m[1];let value=m[2],style='plain';
        if(value===undefined){result[key]={value:'',known:true,state:'unset',source:label};continue;}
        if(!raw&&(value[0]==="'"||value[0]==='"')){
          const q=value[0];style=q==="'"?'single':'double';let full=value.slice(1),end=-1;
          while(true){for(let j=0;j<full.length;j++){if(full[j]==='\\'){j++;continue;}if(full[j]===q){end=j;break;}}if(end>=0)break;if(++i>=lines.length)throw new InputError('Unclosed quoted environment value in '+label+'.');full+='\n'+lines[i];}
          if(full.slice(end+1).trim()&&!full.slice(end+1).trim().startsWith('#'))throw new InputError('Unexpected text after a quoted value in '+label+'.');
          value=full.slice(0,end);if(style==='double')value=value.replace(/\\([nrt\\"'])/g,(_,c)=>({n:'\n',r:'\r',t:'\t'}[c]||c));else value=value.replace(/\\'/g,"'");
        }else if(!raw)value=value.replace(/\s+#.*$/,'').trim();
        const resolved=literal||raw||style==='single'?{value,known:true,refs:[]}:interpolate(value,n=>has(shell,n)?shell[n]:has(result,n)?result[n]:lookup(n));
        result[key]={value:resolved.value,known:resolved.known,state:resolved.known?(resolved.value===''?'empty':'set'):'unknown',source:label};
      }
      return result;
    }
    Object.assign(shell,parseEnv(p.shell||'','supplied shell',absent,{literal:true}));
    const dotenv=parseEnv(p.dotenv||'','.env',n=>has(shell,n)?shell[n]:absent());
    Object.assign(environment,dotenv,shell);
    const lookup=n=>has(environment,n)?environment[n]:absent();
    for(const [name,e]of Object.entries(environment))sources.push({name,...e});
    if(!p.assumeEmpty)warnings.add('Unprovided shell values are unknown. Supplied .env results may change if the real shell overrides them.');
    else warnings.add('Explicit assumption: no shell values exist beyond the ones supplied here.');
    warnings.add('Simulation of supplied configuration only. Image ENV and command-line overrides are not inspected; the real runtime may differ.');
    if(has(environment,'COMPOSE_FILE')||has(environment,'COMPOSE_ENV_FILES'))warnings.add('Compose file/env-file selection variables are not applied. Only the explicitly supplied inputs are analyzed.');
    let document;
    try{document=TCDTYaml.parseDocument(p.compose||'',{merge:true,uniqueKeys:true,intAsBigInt:true,prettyErrors:false});}catch(_){throw new InputError('Could not parse Compose YAML.');}
    if(document.errors.length||document.warnings.length){const issue=document.errors[0]||document.warnings[0],pos=issue.linePos?.[0];throw new InputError('Compose YAML error'+(pos?' at line '+pos.line+', column '+pos.col:'')+'. Source text is withheld.');}
    let model;try{model=document.toJS({maxAliasCount:100});}catch(_){throw new InputError('Unsupported or excessive YAML aliases.');}
    if(!model||typeof model!=='object'||Array.isArray(model)||!model.services||typeof model.services!=='object'||Array.isArray(model.services))throw new InputError('Compose must contain a services mapping.');
    let incomplete=has(environment,'COMPOSE_FILE')||has(environment,'COMPOSE_ENV_FILES'),nodes=0,assigned=0;
    if(model.include){incomplete=true;warnings.add('include is unsupported. Results cover supplied services only and are incomplete.');}
    const unknownPaths=new Set();
    function walk(node,path,depth=0,ancestors=new Set()){
      if(++nodes>50000||depth>30)throw new InputError('Compose exceeds 50,000 nodes or 30 nesting levels.');
      if(typeof node==='string'){const r=interpolate(node,lookup);if(r.refs.length){interpolation.push({path,value:r.value,known:r.known,references:r.refs});if(!r.known)unknownPaths.add(path);}return r.value;}
      if(node===null||typeof node!=='object')return node;
      if(ancestors.has(node))throw new InputError('Cyclic YAML aliases are unsupported.');const next=new Set(ancestors);next.add(node);
      if(Array.isArray(node))return node.map((v,i)=>walk(v,path+'['+i+']',depth+1,next));
      const out=dict();for(const k of Object.keys(node))out[k]=walk(node[k],path?path+'.'+k:k,depth+1,next);return out;
    }
    model=walk(model,'');const serviceNames=Object.keys(model.services);if(serviceNames.length>50)throw new InputError('At most 50 services are supported.');
    const mapped=new Map();for(const f of files){if(!f.path||mapped.has(f.path))throw new InputError('Each env_file input needs a unique matching path.');mapped.set(f.path,f.text||'');}
    const containers=[];
    for(const service of serviceNames){
      const config=model.services[service];if(!config||typeof config!=='object'||Array.isArray(config))throw new InputError('Each service must be a mapping.');
      if(config.extends){incomplete=true;warnings.add('A service uses unsupported extends. Inherited environment values are not included.');}
      const resolved=dict(),history=dict();let missing=false;
      function assign(name,entry){if(++assigned>2000)throw new InputError('At most 2,000 resolved environment assignments are supported.');if(!/^[_a-zA-Z][_a-zA-Z0-9]*$/.test(name))throw new InputError('An environment variable name is outside the supported identifier syntax.');if(!has(history,name))history[name]=[];history[name].push(entry);resolved[name]=entry;}
      const refs=config.env_file===undefined?[]:Array.isArray(config.env_file)?config.env_file:[config.env_file];
      if(refs.length>20)throw new InputError('At most 20 env_file references per service are supported.');
      for(let i=0;i<refs.length;i++){
        const ref=refs[i],path=typeof ref==='string'?ref:ref?.path,required=typeof ref==='object'?ref.required!==false:true,raw=typeof ref==='object'&&ref.format==='raw';
        if(typeof path!=='string')throw new InputError('env_file needs a path string.');
        if(typeof ref==='object'&&ref.format&&ref.format!=='raw'){missing=true;incomplete=true;warnings.add('An env_file format is unsupported. Affected service results are incomplete.');continue;}
        if(!mapped.has(path)){if(required){missing=true;incomplete=true;warnings.add('A required env_file was not supplied. Affected service results are incomplete.');}else warnings.add('An optional env_file was not supplied and is skipped.');continue;}
        const values=parseEnv(mapped.get(path),'env_file #'+(i+1),n=>has(resolved,n)&&resolved[n].state!=='unset'?resolved[n]:lookup(n),{raw});
        for(const [name,entry]of Object.entries(values))assign(name,entry);
      }
      const env=config.environment;
      if(env!==undefined&&env!==null){
        if(Array.isArray(env))env.forEach((line,i)=>{
          if(typeof line!=='string')throw new InputError('Environment list entries must be strings.');const eq=line.indexOf('='),name=eq<0?line:line.slice(0,eq),path='services.'+service+'.environment['+i+']';
          if(eq<0){const e=lookup(name);assign(name,{...e,source:'environment pass-through ('+e.source+')'});}
          else assign(name,{value:line.slice(eq+1),known:!unknownPaths.has(path),state:unknownPaths.has(path)?'unknown':line.slice(eq+1)===''?'empty':'set',source:'environment list'});
        });
        else if(typeof env==='object')for(const [name,value]of Object.entries(env)){
          if(value===null){const e=lookup(name);assign(name,{...e,source:'environment pass-through ('+e.source+')'});}
          else if(['string','number','bigint'].includes(typeof value)){const known=!unknownPaths.has('services.'+service+'.environment.'+name);assign(name,{value:String(value),known,state:known?(String(value)===''?'empty':'set'):'unknown',source:'environment mapping'});}
          else throw new InputError('Environment mapping values must be strings, numbers or null. Quote booleans.');
        }else throw new InputError('environment must be a mapping or list.');
      }
      for(const [name,entry]of Object.entries(resolved))containers.push({service,name,...entry,overridden:history[name].slice(0,-1),incomplete:missing||!!config.extends});
      if(!Object.keys(resolved).length)containers.push({service,name:'(no supplied environment entries)',value:'',known:false,state:missing?'incomplete':'not inspected',source:'Image ENV is not inspected',overridden:[],incomplete:missing});
    }
    const result={sources,interpolation,containers,warnings:[...warnings],incomplete,assumption:p.assumeEmpty?'No other shell variables':'Unprovided shell context unknown',scope:'One supplied Compose file; no runtime, image, CLI or additional-file inspection.'};
    if(new TextEncoder().encode(JSON.stringify(result)).length>8*1024*1024)throw new InputError('Analysis output exceeds 8 MiB. Split the configuration into smaller inputs.');
    return result;
  }
  function report(result,includeValues=false){
    const clean=e=>{const o={...e};if(!includeValues)delete o.value;if(o.overridden)o.overridden=o.overridden.map(clean);return o;};
    return {...result,sources:result.sources.map(clean),interpolation:result.interpolation.map(clean),containers:result.containers.map(clean),valuesIncluded:includeValues};
  }
  scope.TCDTDocker={analyze,report,InputError};
})(typeof self!=='undefined'?self:globalThis);
