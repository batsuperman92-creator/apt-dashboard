'use strict';
const Model=(()=>{
 const meta={all:['전체 기록','all'],'예정':['소집 예정','soon'],'대기':['결과 대기','wait'],'추진':['추진 중','plan'],'개최':['개최','done'],'무산·연기':['무산·연기','cancel']};
 const labels=Object.keys(meta).slice(1);
 const kst=(date=new Date())=>new Date(date.getTime()+32400000).toISOString().slice(0,16);
 const now=()=>kst(),today=()=>now().slice(0,10);
 const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
 const safeLink=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/^\d+(?:\.\d+)*$/.test(u.hostname)&&u.hostname.includes('.')&&!u.hostname.endsWith('.local')}catch{return false}};
 function validate(p) {
   if(!p||p.schema!==1||!Array.isArray(p.records)||p.records.length<150||p.records.length>4000||!Number.isFinite(Date.parse(p.checkedAt))||Date.parse(p.checkedAt)>Date.now()+3600000)throw Error('bad packet');
   const ids=new Set(),keys=new Set();
   for(const x of p.records){
     const key=x.name+'|'+x.date;
     if(!/^u[0-9]+$/.test(x.id)||ids.has(x.id)||keys.has(key)||!labels.includes(x.status))throw Error('invalid identity or status');
     ids.add(x.id);keys.add(key);
     if(!['name','region','summary','place','time','date','agenda','quorum','note'].every(k=>typeof x[k]==='string'&&x[k].length<1800)||!x.name||!x.summary)throw Error('invalid text');
     if((x.date&&!validDate(x.date))||(!x.date&&['개최','예정','대기'].includes(x.status))||(x.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))||!Number.isFinite(Date.parse(x.updated))||Date.parse(x.updated)>Date.parse(p.checkedAt))throw Error('invalid date '+x.id);
     if(x.resume&&(!validDate(x.resume.slice(0,10))||!/^.{10}T([01]\d|2[0-3]):[0-5]\d$/.test(x.resume)))throw Error('invalid resume');
     if(!Array.isArray(x.sources)||!x.sources.length||x.sources.some(s=>!s.label||!safeLink(s.url)))throw Error('invalid sources');
   }
   return p;
 }
 const aliases={KAIST:'카이스트 한국과학기술원',GIST:'지스트 광주과학기술원',DGIST:'디지스트 대구경북과학기술원',UNIST:'유니스트 울산과학기술원','포스텍':'포항공대 포항공과대학교 postech','한국외대':'한국외국어대학교','부산외대':'부산외국어대학교','서울과기대':'서울과학기술대학교','한예종':'한국예술종합학교','장신대':'장로회신학대','한국교통대':'국립한국교통대학교','한국해양대':'국립한국해양대학교','금오공대':'금오공과대학교','한양대':'에리카','동국대':'와이즈','경국대':'국립경국대'};
 const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/교육대(학교)?/g,'교대').replace(/여자대(학교)?/g,'여대').replaceAll('대학교','대').replace(/^국립/,'').replace(/[\s()·.\-]/g,'').replace('와이즈','wise').replace('에리카','erica');
 function matches(x,q){
   let short=x.name.split('(')[0],nick=aliases[short]||'';
   if(['한양대','동국대'].includes(short))nick='';
   let query=normalize(q);return [x.name,nick,x.name.replace(short,nick||short)].some(s=>normalize(s).includes(query));
 }
 const status=(x,at=now())=>x.status==='예정'&&x.date+'T'+(x.time||'23:59')<=at?'대기':x.status;
 const dateOf=(x,day)=>day&&x.resume?.slice(0,10)===day?x.resume:x.date+'T'+(x.time||'23:59');
 const contains=(x,day)=>!day||(day==='none'?!x.date:x.date===day||x.resume?.slice(0,10)===day);
 const nameSort=(a,b)=>a.name.localeCompare(b.name,'ko');
 function query(rows,f,at=now()){
   const order=['예정','대기','개최','추진','무산·연기'];
   let list=rows.filter(x=>(f.stage==='all'||status(x,at)===f.stage)&&(!f.region||x.region.split('·').includes(f.region))&&contains(x,f.day)&&matches(x,f.q));
   return list.sort((a,b)=>{
     if(f.order==='name')return nameSort(a,b);
     if(f.order==='updated')return b.updated.localeCompare(a.updated)||nameSort(a,b);
     const A=status(a,at),B=status(b,at);
     let smart=f.order==='smart';
     if(smart&&A!==B)return order.indexOf(A)-order.indexOf(B);
     if(!a.date||!b.date)return (!!b.date-!!a.date)||nameSort(a,b);
     let mult=f.order==='first'||(smart&&A==='예정')?1:-1;
     return dateOf(a,f.day).localeCompare(dateOf(b,f.day))*mult||nameSort(a,b);
   });
 }
 const csvCell=v=>{let s=String(v??'');return '"'+(/^\s*[=+@\-\t\r]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'};
 function csv(data,stamp){let rows=[['대학·캠퍼스','지역','상태','소집일','소집 시각','장소','주요 안건·결과','세부 내용','정족수·요건','속개 예정(한국 시각)','참고','출처','자료 변경 시각','검색 기준 시각'],...data.map(x=>[x.name,x.region,meta[status(x)][0],x.date,x.time,x.place,x.summary,x.agenda,x.quorum,x.resume,x.note,x.sources.map(s=>s.label+' '+s.url).join(' | '),x.updated,stamp])];return '\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')}
 return {meta,labels,now,today,kst,validate,status,query,csv,contains};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Model;
