'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.5',
 share:'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M5 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M8 10.5l7-4 M8 13.5l7 4',
 download:'M12 3v12 M7 10l5 5 5-5 M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M3 10h18 M8 3v4 M16 3v4',
 list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.7 M3 12h.7 M3 18h.7',
 search:'M17.5 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
 down:'M6 9l6 6 6-6',close:'M6 6l12 12 M6 18L18 6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
 refresh:'M21 11a9 9 0 0 0-15-6L3 8 M3 3v5h5 M3 13a9 9 0 0 0 15 6l3-3 M21 21v-5h-5',
 reset:'M4 11a8 8 0 1 1 2 7 M3 5v6h6',sort:'M3 6h15 M3 12h10 M3 18h5 M18 11v9 M15 17l3 3 3-3',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 doc:'M5 3h10l4 4v14H5z M9 11h6 M9 15h5 M14 3v5h5',
 link:'M10.5 13.5a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7 M13.5 10.5a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
const icon=k=>'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon));
const {labels,meta,today,now,status,validate,kst,query,contains}=Model;
const weekdays='일월화수목금토',pad=n=>String(n).padStart(2,'0');
const dayLabel=d=>d?d.slice(5,7)+'.'+d.slice(8,10)+' ('+weekdays[new Date(d.slice(0,10)).getUTCDay()]+')':'미정';
const when=t=>kst(new Date(t)).replace('T',' ').replaceAll('-','.');
const badge=x=>'<span class="badge '+meta[status(x,at)][1]+'">'+meta[status(x,at)][0]+'</span>';
const feed='https://raw.githubusercontent.com/batsuperman92-creator/apt-dashboard/campus-assembly-data/campus-assembly/current.json';
const secondaryFeed=feed.replace('/campus-assembly-data/','/refs/heads/campus-assembly-data/');
const cacheKey='campus-assembly-v1';
let data,filtered=[],busy=false,toastTimer,at=now(),activeId='',detailOpen=false;
const params=new URLSearchParams(location.search);
const f={stage:labels.includes(params.get('status'))?params.get('status'):'all',region:params.get('region')||'',day:params.get('day')||'',q:(params.get('q')||'').slice(0,100),order:'smart',cal:params.get('view')==='calendar',page:1};
let month=(/^\d{4}-\d{2}-\d{2}$/.test(f.day)?f.day:today()).slice(0,7);
const limit=15;
const toast=(s)=>{const t=$('toast');t.textContent=s;t.hidden=false;if($('dialog').open)$('dialog').append(t);else document.body.append(t);clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2600)};
const option=(val,text)=>new Option(text,val);
function filters(){
 const region=$('region'),days=$('dates');
 region.replaceChildren(option('','전체 지역'),...[...new Set(data.records.flatMap(x=>x.region.split('·')))].sort((a,b)=>a.localeCompare(b,'ko')).map(x=>option(x,x)));
 const dates=[...new Set(data.records.flatMap(x=>[x.date,x.resume?.slice(0,10)]).filter(Boolean))].sort();
 days.replaceChildren(option('','전체 날짜'),...dates.map(d=>option(d,dayLabel(d)+(d===today()?' 오늘':''))),option('none','날짜 미정'));
 region.value=f.region;f.region=region.value;days.value=f.day;f.day=days.value;
 if(!f.region)region.value='';if(!f.day)days.value='';if($('query').value!==f.q)$('query').value=f.q;
 if(f.cal&&!f.day&&!dates.some(d=>d.startsWith(month)))month=dates.at(-1)?.slice(0,7)||month;
}
function currentURL(id=''){
 const u=new URL(location.pathname,location.origin);
 if(id){u.searchParams.set('id',id);return u.href}
 for(const [key,value] of Object.entries({status:f.stage==='all'?'':f.stage,region:f.region,q:f.q,day:f.day,view:f.cal?'calendar':''}))if(value)u.searchParams.set(key,value);
 return u.href;
}
function syncLink(){history.replaceState(null,'',currentURL(activeId))}
function stats(){
 const n={all:data.records.length};for(const k of labels)n[k]=0;for(const x of data.records)n[status(x,at)]++;
 $('stats').innerHTML=Object.keys(meta).map(k=>'<button class="stat '+meta[k][1]+'" aria-pressed="'+(k===f.stage)+'" data-stage="'+k+'"><small>'+(k==='all'?icon('grid'):'')+meta[k][0]+'</small><strong>'+n[k]+'<span>건</span></strong></button>').join('');
}
function showRow(x){
 const res=x.resume?.slice(0,10)===f.day;
 const sub=x.resume?'<small class="sub">'+dayLabel(x.resume)+' '+x.resume.slice(11)+' 속개 공지</small>':'';
 let date=x.date?dayLabel(x.date)+'&nbsp; '+(x.time||'시각 미정'):(x.status==='무산·연기'?'미소집':'미정');
 const cell=(ic,val)=>'<span class="mobile">'+icon(ic)+'</span><span class="cell">'+esc(val)+'</span>';
 return '<tr class="record" data-id="'+x.id+'"><td class="school"><button aria-haspopup="dialog" aria-label="'+esc(x.name)+' 상세 보기">'+esc(x.name)+'</button></td><td>'+badge(x)+'</td><td><span class="mobile">'+icon('calendar')+'</span><span>'+date+'</span>'+sub+'</td><td>'+cell('pin',res&&['u13','u20'].includes(x.id)?'속개 장소 미정':x.place||(x.status==='추진'?'미정':'미확인'))+'</td><td>'+cell('doc',x.summary)+'</td><td>'+icon('right')+'</td></tr>'
}
function pages(){
 const end=Math.ceil(filtered.length/limit),p=f.page,a=Math.max(1,Math.min(p-2,end-4));
 let html='';
 const btn=(i,txt,label)=>'<button data-page="'+i+'" aria-label="'+label+'" '+(i===p?'aria-current="page"':'')+(i<1||i>end?' disabled':'')+'>'+txt+'</button>';
 if(end>1){html=btn(p-1,icon('left'),'이전 페이지');for(let i=a;i<=Math.min(a+4,end);i++)html+=btn(i,i,i+'페이지');html+=btn(p+1,icon('right'),'다음 페이지')}
 $('pager').innerHTML=html;
}
function drawCalendar(){
 const [year,m]=month.split('-').map(Number),off=new Date(Date.UTC(year,m-1,1)).getUTCDay(),last=new Date(Date.UTC(year,m,0)).getUTCDate();
 const list=query(data.records,{...f,day:''},at);
 let html='<div class="month"><div><button data-step="-1" aria-label="이전 달">'+icon('left')+'</button><b>'+year+'년 '+m+'월</b><button data-step="1" aria-label="다음 달">'+icon('right')+'</button></div><button class="outline" style="width:auto" data-step="all">전체 날짜</button></div><div class="grid">'+Array.from(weekdays).map(d=>'<span>'+d+'</span>').join('')+'<div class="outside"></div>'.repeat(off);
 for(let i=1;i<=last;i++){
   const key=month+'-'+pad(i),rows=list.filter(x=>contains(x,key)),n=rows.length;
   html+='<button class="day '+(key===today()?'today ':'')+(f.day===key?'chosen':'')+'" data-date="'+key+'" aria-pressed="'+(f.day===key)+'" aria-label="'+m+'월 '+i+'일 '+n+'건" '+(n?'':'disabled')+'><b>'+i+'</b>'+(n?'<span>'+n+'건</span><small>'+esc(rows[0].name)+(n>1?' 외 '+(n-1)+'건':'')+'</small>':'')+'</button>';
 }
 html+='<div class="outside"></div>'.repeat((7-(off+last)%7)%7)+'</div><div class="daycap">'+(f.day?f.day==='none'?'일정 미정 기록':dayLabel(f.day)+' 소집·속개 기록':'날짜를 선택하면 아래에 해당 일정을 표시합니다. 미정 기록은 날짜 필터에서 볼 수 있습니다.')+'</div>';
 $('calendar').innerHTML=html;
}
function render(reset=true){
 if(!data)return;at=now();if(reset)f.page=1;
 stats();filtered=query(data.records,f,at);
 f.page=Math.min(f.page,Math.ceil(filtered.length/limit)||1);
 $('rows').innerHTML=filtered.slice((f.page-1)*limit,f.page*limit).map(showRow).join('');
 $('count').textContent=filtered.length+'건';$('empty').hidden=!!filtered.length;$('tablewrap').hidden=!filtered.length;$('download').disabled=!filtered.length;
 $('clear').hidden=!f.q&&!f.day&&!f.region&&f.stage==='all';
 $('listBtn').setAttribute('aria-pressed',String(!f.cal));$('calBtn').setAttribute('aria-pressed',String(f.cal));
 $('calendar').hidden=!f.cal;if(f.cal)drawCalendar();pages();syncLink();
}
function reset(){Object.assign(f,{stage:'all',q:'',day:'',region:'',order:'smart'});$('order').value='smart';month=today().slice(0,7);filters();render()}
function dialog(title,content){
 $('body').innerHTML=content;$('kicker').textContent=title;
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;
}
function details(x){
 if(!x)return;activeId=x.id;detailOpen=true;syncLink();
 const row=(k,v)=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>';
 const lines=x.agenda.split(/\s\/\s(?=[①②③④]|[가나다라]\.|안건|제?\d+[.호]|위임|후속|\[안건|[ⅠⅡⅢ])/).map(s=>'<p>'+esc(s)+'</p>').join('');
 const stamp=when(x.updated);
 dialog(x.region+' · 학생총회 기록','<h2 id="dTitle">'+esc(x.name)+badge(x)+'</h2><dl>'+row('소집 일시',x.date?x.date.slice(0,4)+'.'+dayLabel(x.date)+' '+(x.time||'시각 미정')+' '+(x.status==='무산·연기'?'(당초 일정)':''):x.status==='추진'?'미정':'미소집')+row('장소',x.place||'미확인')+(x.resume?row('속개 공지',dayLabel(x.resume)+' '+x.resume.slice(-5)):'')+(x.quorum?row('성립 요건',x.quorum):'')+'</dl><h3>'+esc(x.summary)+'</h3>'+lines+(x.note?'<p class="note">'+esc(x.note)+'</p>':'')+'<h3>출처</h3><div class="sources">'+x.sources.map(s=>'<a href="'+esc(s.url)+'" rel="noopener noreferrer" target="_blank">'+esc(s.label)+icon('link')+'</a>').join('')+'</div><div class="bottom"><small>'+stamp+' 자료 변경</small><button class="outline" id="copyRecord">'+icon('link')+'기록 링크 복사</button></div>');
 $('copyRecord').onclick=()=>share(false,x);
}
function about(){
 detailOpen=false;
 dialog('캠퍼스 기록실','<h2 id="dTitle">자료 출처와 집계 기준</h2><p>조희대 대법원장 탄핵소추와 관련해 학생총회를 소집했거나 추진한 전국 대학의 기록입니다. 전체 대학을 빠짐없이 조사한 공식 통계는 아닙니다.</p><h3>무엇을 한 건으로 세나요?</h3><p>캠퍼스가 따로 소집한 총회와 무산 뒤 다시 소집한 총회는 각각 셉니다. 공동 총회와 정회 뒤 속개는 한 건입니다. 달력에는 소집일과 속개일을 함께 표시합니다. 총학생회장 탄핵 등 별개 안건만 다룬 총회는 제외합니다.</p><h3>진행 상태는 어떻게 구분하나요?</h3><p>소집 예정은 날짜가 공지되거나 보도된 경우입니다. 예정 시각이 지나면 결과 대기로 표시합니다. 시각을 모르면 당일 자정까지 예정으로 남습니다. 추진 중은 서명이나 의견 수렴 등을 진행하는 단계입니다.</p><p>개최는 관련 안건을 실제로 논의하거나 표결한 경우입니다. 규탄안 가결 건수와는 다릅니다. 후속 안건만 남은 경우도 포함합니다. 무산·연기에는 소집 취소, 서명 미달, 정족수 미달과 유회가 포함됩니다.</p><h3>어떤 자료를 쓰나요?</h3><p>2026년 12월30일자 학생총회 현황표를 바탕으로 대학과 학생회 공지, 학내 언론과 언론사 보도를 대조합니다. ‘관련 게시물’은 기초 자료에 수록된 링크로, 소집 공고와 최종 의결 결과는 서로 다를 수 있습니다. 일부 게시물은 로그인이 필요합니다.</p><p>시각은 모두 한국 시각입니다. 표수는 안건별로 집계하며 출석 인원과 투표 인원은 다를 수 있습니다. 숫자가 나란히 표시되면 찬성·반대·기권 순입니다.</p><h3>갱신 방식</h3><p>하루 네 차례 공개 자료를 검색합니다. 보도 지연이나 접근 제한으로 빠지는 기록이 있을 수 있습니다. 상단 시각은 마지막 검색 기준이며, 각 상세 화면에는 해당 기록이 바뀐 시각을 표시합니다. 참석 전에는 주최 측의 최신 공지를 확인하세요.</p>');
}
async function share(native,x){
 const url=currentURL(x?.id),title=x?x.name+' 학생총회 현황':'전국 대학 학생총회 현황';
 if(native&&navigator.share){try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);toast('링크를 복사했습니다.')}catch{window.prompt('아래 주소를 복사하세요.',url)}
}
function download(){
 const url=URL.createObjectURL(new Blob([Model.csv(filtered,data.checkedAt)],{type:'text/csv;charset=utf-8;'})),a=document.createElement('a');
 a.download='학생총회_현황_'+today()+'_'+filtered.length+'건.csv';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
$('rows').onclick=e=>{let tr=e.target.closest('tr');if(tr)details(filtered.find(x=>x.id===tr.dataset.id))};
$('dialog').onclose=()=>{activeId='';detailOpen=false;syncLink();$('toast').hidden=true};
$('dialog').onclick=e=>{if(e.target===$('dialog')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
$('close').onclick=()=>$('dialog').close();$('about').onclick=$('how').onclick=about;$('share').onclick=()=>share(true);
$('stats').onclick=e=>{let b=e.target.closest('[data-stage]');if(!b)return;let k=b.dataset.stage;f.stage=k===f.stage?'all':k;render();if(e.detail===0)$('stats').querySelector('[data-stage="'+k+'"]').focus()};
$('query').oninput=e=>{f.q=e.target.value;render()};
$('region').onchange=e=>{f.region=e.target.value;render()};$('dates').onchange=e=>{f.day=e.target.value;if(f.day&&f.day!=='none')month=f.day.slice(0,7);render()};
$('order').onchange=e=>{f.order=e.target.value;render()};
$('reset').onclick=$('clear').onclick=reset;$('download').onclick=download;
$('pager').onclick=e=>{let btn=e.target.closest('button');if(!btn||btn.disabled)return;f.page=+btn.dataset.page;render(false);$('tablewrap').scrollIntoView({block:'start'});$('rows').querySelector('button')?.focus({preventScroll:true})};
$('calBtn').onclick=()=>{if(!data)return;f.cal=true;filters();render()};$('listBtn').onclick=()=>{f.cal=false;render()};
$('calendar').onclick=e=>{let btn=e.target.closest('button');if(!btn||btn.disabled)return;let {step,date}=btn.dataset;if(step){if(step!=='all'){let d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+Number(step));month=d.toISOString().slice(0,7)}f.day=''}else f.day=f.day===date?'':date;$('dates').value=f.day;render()};
function message(s){$('message').textContent=s;$('message').hidden=!s}
let linked=params.get('id');
function accept(p){
 if(data&&Date.parse(data.checkedAt)>=Date.parse(p.checkedAt))return;
 data=p;filters();$('stamp').textContent=when(p.checkedAt)+' 기준';render(false);
 if(linked){let x=p.records.find(x=>x.id===linked);if(x){linked=null;details(x)}}
 else if(detailOpen&&activeId){const x=p.records.find(x=>x.id===activeId);if(x)details(x)}
}
const cached=()=>{try{return validate(JSON.parse(localStorage.getItem(cacheKey)))}catch{return null}};
async function getJSON(url){const controller=new AbortController();const t=setTimeout(()=>controller.abort(),9500);try{const res=await fetch(url,{signal:controller.signal,cache:'no-cache',referrerPolicy:'no-referrer',credentials:'omit'});if(!res.ok)throw Error('request');return validate(await res.json())}finally{clearTimeout(t)}}
async function refresh(manual=false){
 if(busy)return;busy=true;$('reload').setAttribute('aria-busy','true');
 if(!data){const cache=cached();if(cache)accept(cache);try{accept(await getJSON('current.json'))}catch{}}
 try{
   const version=manual?Date.now():Math.floor(Date.now()/300000);
   let p=await getJSON(feed+'?v='+version).catch(()=>getJSON(secondaryFeed+'?v='+version));
   if(data&&Date.parse(p.checkedAt)<Date.parse(data.checkedAt)){
     const alt=await getJSON(secondaryFeed+'?check='+Date.now()).catch(()=>null);
     if(alt&&Date.parse(alt.checkedAt)>Date.parse(p.checkedAt))p=alt;
   }
   accept(p);try{localStorage.setItem(cacheKey,JSON.stringify(data))}catch{}
   const lag=Date.parse(p.checkedAt)<Date.parse(data.checkedAt);
   message(Date.now()-Date.parse(data.checkedAt)>14*3600000?'마지막 자료 확인 후 14시간이 지났습니다. 학교별 최신 공지를 함께 확인하세요.':'');
   if(manual)toast(lag?'더 최근에 저장된 기록을 유지했습니다.':'최신 자료를 다시 확인했습니다.');
 }catch{
   message(data?'갱신 서버에 연결하지 못해 마지막으로 저장된 기록을 표시합니다.':'기록을 불러오지 못했습니다. 새로고침 버튼으로 다시 시도하세요.');
   if(!data)$('stamp').textContent='자료 연결 실패';
 }finally{
   if(linked&&data){toast('해당 기록을 찾지 못했습니다.');linked=null}
   $('reload').setAttribute('aria-busy','false');busy=false;
 }
}
$('reload').onclick=()=>refresh(true);
refresh();
setInterval(()=>{if(document.visibilityState==='visible')refresh()},300000);
setInterval(()=>{if(data&&document.visibilityState==='visible'&&at!==now())render(false)},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(data)render(false);refresh()}});
