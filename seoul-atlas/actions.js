const pages={map:mapView,list:listView,history:historyView,rebuild:rebuildView,future:futureView,about:aboutView}
function render(top=false){
 if(typeof location.search==='string'){
  const pref=new URLSearchParams(location.search)
  if(S.scale===500)pref.delete('scale');else pref.set('scale',S.scale)
  const next=pref.toString()?'?'+pref.toString():''
  if(next!==location.search){try{history.replaceState(null,'',location.pathname+next+location.hash)}catch{}}
 }
 $('#tip').style.display='none'
 $('nav').innerHTML=Object.entries(tabs).map(([k,n])=>btn('nav',k,n,S.tab===k?'current':'')).join('')
 $('.guide').classList.toggle('current',S.tab==='about')
 app.innerHTML=pages[S.tab]()
 if(top)window.scrollTo(0,0)
 const current=$('nav .current')
 if(current&&$('nav').scrollWidth>$('nav').clientWidth)$('nav').scrollLeft=current.offsetLeft-$('nav').offsetLeft-30
 document.title=(tabs[S.tab]||'자료와 방법')+' | 서울 대단지 연대기'
}
function go(tab){
 if(dlg.open)dlg.close()
 S.tab=tab
 if(location.hash!=='#'+tab){try{history.pushState(null,'','#'+tab)}catch{location.hash=tab}}
 render(true)
}
function restore(){S.tab=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'map';if(dlg.open)dlg.close();render(true)}
const querySize=new URLSearchParams(location.search||'').get('scale')
if(querySize!==null&&scaleChoices.some(([v])=>String(v)===querySize))S.scale=Number(querySize)
window.addEventListener('popstate',restore)
function toast(message){$('#toast').innerText=message;$('#toast').classList.add('show');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
function change(k,v){
 const y=window.scrollY
 if(k==='old'||k==='fresh'){$('#'+k+'chart').innerHTML=rebGraph(R[S.ri][k],v);return}
 if(k==='detailArea'){detail(S.detailId,v);return}
 S[k]=typeof S[k]==='number'?+v:typeof S[k]==='boolean'?v==='true'||v===true:v
 if(k==='span'){
  if(S.until-S.from+1<S.span)S.from=Math.max(1990,S.until-S.span+1)
  S.until=Math.max(S.until,S.from+S.span-1)
 }
 if(k==='region')S.gu='all'
 if(k==='scale'){S.fa=null;S.fId=null}
 if(k==='fgu'||k==='fId')S.fa=null
 if(k==='fgu')S.fId=null
 if(k==='sort')S.order=-1
 if(k==='period')S.sort=S.period==='first'?'cagr':'pct'
 if(S.b<=S.a)S.a=S.b-1
 S.limit=40
 render()
 if(k==='scale'&&S.tab==='map')window.scrollTo(0,0)
 else if(k==='hy')document.getElementById('yeardetail').scrollIntoView({block:'start'})
 else if(k==='adjust')window.scrollTo(0,y)
}
function download(kind){
 let data,name
 if(kind==='size'){
  name='단지규모별_'+S.a+'_'+S.b
  data=[['단지 규모','권역','시작연도','종료연도','대상 단지','비교 단지','상승률(%)','상승액(만원)','연평균(%)','고점 대비(%)','면적','최소 거래','준공 시기'],...bySize().map(g=>[g.label,S.region==='all'?'서울 전역':S.region,S.a,S.b,g.all,g.n,g.pct,g.delta,g.cagr,g.draw,areaOpts.find(a=>a[0]===S.area)?.[1],S.min,S.era])]
 }else if(kind==='gu'){
  name='자치구_'+scaleLabel()+'_'+S.a+'_'+S.b
  data=[['자치구','시작','종료','대상단지','비교단지','상승률(%)','상승액(만원)','연평균(%)','고점대비(%)','면적','최소거래','단지 규모','준공시기'],...sorted(group(compareData(true),c=>c.gu,guList).filter(t=>t.all),S.metric,S.dir).map(t=>[t.name,S.a,S.b,t.all,t.n,t.pct,t.delta,t.cagr,t.draw,S.area,S.min,scaleLabel(),S.era])]
 }else if(kind==='complex'||kind==='roster'){
  name=kind==='roster'?'대단지_명부':'단지별_가격비교_'+scaleLabel()
  let base=c=>[c.id,c.gu,c.dong,c.name,c.address,c.year,c.households,c.sale,c.category,c.tradeIds.join(' / ')],keys=['관리코드','구','동','단지명','주소','사용승인연도','세대수','분양구분','유형','매매코드']
  data=kind==='roster'?[keys,...C.map(base)]:[[...keys,'전용면적대(㎡)','시작','종료','시작가(만원)','종료가(만원)','시작건수','종료건수','상승률(%)','상승액(만원)','연평균(%)','고점대비(%)','유효거래건수','실질변동률(%)'],...tableRows().map(t=>[...base(t.c),t.size,t.a,t.b,t.start,t.last,t.n1,t.n2,t.pct,t.delta,t.cagr,t.draw,t.vol,S.b===2026?null:t.real])]
 }else if(kind==='detail'){
  const c=C.find(x=>x.id===S.detailId); name=c.name+'_연간가격';data=[['단지명','전용면적대(㎡)','계약연도','중위가(만원)','건수','최저(만원)','최고(만원)'],...Object.entries(c.s).flatMap(([a,x])=>x.map(p=>[c.name,a,...p]))]
 }else if(kind==='history'){
  name='시장연대기';data=[['기준','시작연도','종료연도','누적변동률(%)','종료연도 주요사건'],...windows().map(t=>[histLabels[S.hist],t.start,t.year,t.pct,E.filter(e=>e.date.startsWith(String(t.year))).map(e=>e.title).join(' / ')])]
 }else{
  name='재건축';data=[['구','동','종전 단지','신축 단지','종전 세대','신축 세대','순증','인가일','종료 기준','종료일','기간(개월)','비고','출처'],...rebuildRows().map(r=>[r.gu,r.dong,r.before,r.after,r.oldUnits,r.newUnits,r.gain,r.approved,r.basis,r.end,r.durationMonths,r.description,r.sources.map(s=>s.url).join(' ')])]
 }
 let safe=x=>{let v=typeof x==='number'?String(+x.toFixed(6)):String(x??'');if(typeof x==='string'&&/^[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
 let href=URL.createObjectURL(new Blob(['\ufeff'+data.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}))
 let a=document.createElement('a');a.href=href;a.download='서울_'+name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),4000)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]')
 if(!el){if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close();return}
 let {act,v}=el.dataset
 switch(act){
  case 'home':Object.assign(S,defaults);go('map');return
  case 'nav':go(v);return
  case 'set':change(...v.split('|'));return
  case 'reset':Object.assign(S,defaults);break
  case 'cell':{
   const [g,y]=v.split('|')
   Object.assign(S,{a:+y-S.step,b:+y,gu:g,period:'fixed',sort:S.metric,order:-1,query:'',type:'all',limit:40,only:true})
   go('list');return
  }
  case 'direction':S.dir*=-1;break
  case 'order':S.order*=-1;break
  case 'gu':if(!guList.includes(v))return;S.gu=v;if(S.region!=='all'&&!H.districts[S.region].includes(v))S.region='all';Object.assign(S,{period:'fixed',sort:S.metric,query:'',type:'all',order:S.dir,only:false,limit:40});go('list');return
  case 'cohort':S.era=v;S.gu='all';S.query='';S.type='all';S.period='fixed';S.sort=S.metric;S.only=false;go('list');return
  case 'sort':S.order=S.sort===v?-S.order:-1;S.sort=v;break
  case 'more':S.limit+=40;break
  case 'pin':{
   let i=S.pins.indexOf(v)
   if(i>=0)S.pins.splice(i,1);else if(S.pins.length===4){toast('동시에 4곳까지 비교할 수 있습니다.');return}
   else S.pins.push(v)
   if(dlg.open){el.outerHTML=pinButton(C.find(t=>t.id===v));toast('비교 목록 '+S.pins.length+'곳')}
   break
  }
  case 'unpin':S.pins=[];break
  case 'detail':detail(v,S.tab==='future'?S.fa:undefined);return
  case 'close':dlg.close();return
  case 'hy':S.hy=+v;go('history');$('#yeardetail').scrollIntoView({block:'start'});return
  case 'toMap':Object.assign(S,defaults,{b:+v,a:+v-1});go('map');return
  case 'rebdetail':rebdetail(+v);return
  case 'fDetail':S.fId=S.detailId;if(!fits(C.find(t=>t.id===S.fId)))S.scale=500;S.fa=String(S.detailArea);S.fgu=C.find(t=>t.id===S.fId).gu;S.adjust=0;S.rich=false;go('future');return
  case 'csv':download(v);return
 }
 render()
})
document.addEventListener('change',e=>{
 let el=e.target,k=el.dataset.key
 if(el.id==='adjust'){change('adjust',el.value);$('#adjust')?.focus({preventScroll:true});return}
 if(k&&el.type!=='search')change(k,el.type==='checkbox'?el.checked:el.value)
})
function updateSearch(el){
 let k=el.dataset.key,pos=el.selectionStart
 S[k]=el.value;S.limit=40;render()
 let field=$('[data-key="'+k+'"]');field.focus({preventScroll:true});field.setSelectionRange(pos,pos)
}
document.addEventListener('compositionend',e=>{if(e.target.type==='search')updateSearch(e.target)})
document.addEventListener('input',e=>{
 if(e.target.type==='search'&&!e.isComposing&&e.target.isConnected)updateSearch(e.target)
 if(e.target.id==='adjust'){
 const v=+e.target.value;S.adjust=v
 const box=document.createElement('div');box.innerHTML=futureView()
 $('.scenario').innerHTML=box.querySelector('.scenario').innerHTML
 $('.slider b').textContent=signed(v)+v+'%p'
 }
})
document.addEventListener('keydown',e=>{if(e.target.matches('g[data-act]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}})
document.addEventListener('pointermove',e=>{
 const t=e.target.closest('[data-tip]'),box=$('#tip')
 if(!t||e.pointerType==='touch'){box.style.display='none';return}
 if(dlg.open&&!dlg.contains(box))dlg.append(box)
 else if(!dlg.open&&dlg.contains(box))document.body.append(box)
 box.textContent=t.dataset.tip;box.style.display='block'
 box.style.left=Math.max(6,Math.min(window.innerWidth-box.offsetWidth-10,e.clientX+12))+'px'
 box.style.top=(e.clientY>window.innerHeight-80?e.clientY-54:e.clientY+16)+'px'
})
dlg.addEventListener('close',()=>{$('#tip').style.display='none';document.body.append($('#tip'))})
window.addEventListener('scroll',()=>{$('#tip').style.display='none'},{passive:true})
restore()

