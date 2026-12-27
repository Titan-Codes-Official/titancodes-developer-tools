/* Titan Codes five-field schedule calculator. GPL-2.0-or-later. */
(function (scope) {
  'use strict';
  const monthNames = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const dayNames = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
  function parse(expression) {
    if (typeof expression !== 'string' || expression.length > 256) throw Error('Use an expression of at most 256 characters.');
    const fields = expression.trim().toUpperCase().split(/\s+/);
    if (fields.length !== 5) throw Error('Use exactly five fields: minute hour day-of-month month day-of-week. Seconds, commands and Quartz syntax are unsupported.');
    const specs = [[0,59],[0,23],[1,31],[1,12],[0,7]];
    const sets = fields.map((field, i) => {
      let normalized = field;
      if (i === 3) monthNames.forEach((n,j) => normalized = normalized.replace(new RegExp(n,'g'),String(j+1)));
      if (i === 4) dayNames.forEach((n,j) => normalized = normalized.replace(new RegExp(n,'g'),String(j)));
      if (!/^[\d*,/\-]+$/.test(normalized)) throw Error('Unsupported syntax in field ' + (i+1) + '. Use numbers, names, *, lists, ranges and steps.');
      const values = new Set(), [min,max] = specs[i];
      normalized.split(',').forEach(part => {
        if (!part || !/^(?:\*|\d+(?:-\d+)?)(?:\/\d+)?$/.test(part)) throw Error('Invalid range, list or step in field ' + (i+1) + '.');
        const [range, stepText] = part.split('/'), step = stepText === undefined ? 1 : Number(stepText);
        if (!Number.isSafeInteger(step) || step < 1 || step > max-min+1) throw Error('Step outside the allowed range in field ' + (i+1) + '.');
        let start, end;
        if (range === '*') { start=min; end=max; }
        else { const pair=range.split('-').map(Number);start=pair[0];end=pair.length===2?pair[1]:(stepText===undefined?start:max); }
        if (start < min || end > max || start > end) throw Error('Value outside the allowed range in field ' + (i+1) + '.');
        for(let v=start;v<=end;v+=step) values.add(i===4&&v===7?0:v);
      });
      return [...values].sort((a,b)=>a-b);
    });
    return { expression: fields.join(' '), fields, sets };
  }
  function describe(p) {
    const [minute,hour,dom,month,dow]=p.fields;
    const list=(arr,names,offset=0)=>arr.map(v=>names?names[v-offset]:String(v)).join(', ');
    const time=hour==='*'&&minute==='*'?'Every minute':hour==='*'?'At minute(s) '+list(p.sets[0])+' of every hour':minute==='*'?'Every minute during hour(s) '+list(p.sets[1]):'At hour(s) '+list(p.sets[1])+' and minute(s) '+list(p.sets[0]);
    let dates='';
    if(dom!=='*'&&dow!=='*') dates=' on day(s) '+list(p.sets[2])+' of the month OR '+list(p.sets[4],dayNames);
    else if(dom!=='*') dates=' on day(s) '+list(p.sets[2])+' of the month';
    else if(dow!=='*') dates=' on '+list(p.sets[4],dayNames);
    if(month!=='*') dates+=' in '+list(p.sets[3],monthNames,1);
    return time+dates+'. Hours use the 24-hour clock in the selected timezone.';
  }
  function calculate(payload) {
    const p=parse(payload.expression), zone=payload.zone||'UTC', from=new Date(payload.reference);
    if (!Number.isFinite(from.getTime()) || from.getUTCFullYear()<2000 || from.getUTCFullYear()>2100) throw Error('Choose a valid reference instant between years 2000 and 2100.');
    let formatter;
    try { formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}); } catch (_) { throw Error('Choose a valid named timezone.'); }
    const local=instant=>{const o={};formatter.formatToParts(new Date(instant)).forEach(x=>{if(x.type!=='literal')o[x.type]=Number(x.value);});return o;};
    const offset=instant=>{const l=local(instant);return Date.UTC(l.year,l.month-1,l.day,l.hour,l.minute,l.second)-Math.floor(instant/1000)*1000;};
    const startLocal=local(from.getTime()), end=new Date(from);end.setUTCFullYear(end.getUTCFullYear()+8);
    let day=Date.UTC(startLocal.year,startLocal.month-1,startLocal.day), iterations=0;
    const runs=[], max=10, horizon=end.getTime();
    while(day<=horizon+86400000&&runs.length<max) {
      if(++iterations>2930) break;
      const civil=new Date(day), y=civil.getUTCFullYear(),m=civil.getUTCMonth()+1,d=civil.getUTCDate(),weekday=civil.getUTCDay();
      const a=p.sets[2].includes(d),b=p.sets[4].includes(weekday);
      const dayMatch=p.fields[2]==='*'?b:p.fields[4]==='*'?a:a||b;
      if(p.sets[3].includes(m)&&dayMatch) {
        const offsets=new Set([-36,-12,0,12,36].map(h=>offset(day+12*3600000+h*3600000))), matches=[];
        for(const h of p.sets[1]) for(const min of p.sets[0]) for(const off of offsets) {
          const t=Date.UTC(y,m-1,d,h,min)-off;
          if(t<=from.getTime()||t>horizon)continue;
          const got=local(t);
          if(got.year===y&&got.month===m&&got.day===d&&got.hour===h&&got.minute===min)matches.push(t);
        }
        for(const t of [...new Set(matches)].sort((a,b)=>a-b)) {
          const off=offset(t)/60000, sign=off>=0?'+':'-', abs=Math.abs(off), label='UTC'+sign+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0');
          runs.push({ local:formatter.format(new Date(t)),zone,offset:label,utc:new Date(t).toISOString() });if(runs.length===max)break;
        }
      }
      day+=86400000;
    }
    return {expression:p.expression,description:describe(p),zone,reference:from.toISOString(),horizon:end.toISOString(),runs,note:runs.length<10?'Found '+runs.length+' matches within the eight-year search horizon. This does not prove that no later match exists.':'Next 10 matches strictly after the reference instant.',policy:'Missing local clock times are skipped. Repeated matching times appear twice with distinct UTC offsets. Both restricted day fields use OR. This preview does not execute jobs.'};
  }
  scope.TCDTCron={parse,calculate,describe};
})(typeof self!=='undefined'?self:globalThis);
