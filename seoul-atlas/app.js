'use strict';
const $=q=>document.querySelector(q),app=$('#app'),dlg=$('dialog')
const tabs={map:'지역 비교',list:'단지 탐색',history:'시장 연대기',rebuild:'재건축',future:'미래 시나리오'}
const paths={download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',reset:'M4 11A8 8 0 1 1 7 18M4 4v7h7',sort:'M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4',calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',close:'M6 6l12 12M6 18 18 6',info:'M12 11v6m0-10v.5M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0',check:'M4 12l6 6L20 6',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',chart:'M3 19h18M4 15l6-7 4 3 6-7',clock:'M12 6v6l4 2M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0',pin:'M6 3h12v18l-6-4-6 4z',building:'M3 21h18M5 21V6l8-3v18m0-13h6v13M8 9h1m-1 4h1m-1 4h1m7-5h.4m-.4 4h.4'}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(act,v,text,cl='btn')=>`<button class="${cl}" data-act="${act}" data-v="${esc(v)}">${text}</button>`
const sel=(prop,opts,label,cl='',value=S[prop])=>`<select aria-label="${label}" data-key="${prop}" class="${cl}">${opts.map(t=>{let [v,l]=Array.isArray(t)?t:[t,t];return `<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`}).join('')}</select>`
const seg=(prop,opts)=>`<div class="seg">${opts.map(([v,l])=>btn('set',prop+'|'+v,l,v===S[prop]?'on':'')).join('')}</div>`
const head=(title,sub,right='')=>`<div class="pageHead"><div><h1>${title}</h1><p>${sub}</p></div>${right}</div>`
const dl=kind=>btn('csv',kind,icon('download')+'CSV 저장','btn export')
const chips=(list)=>`<div class="kpis">${list.map(([t,v,n])=>`<div><span>${t}</span><strong>${v}</strong>${n?`<small>${n}</small>`:''}</div>`).join('')}</div>`
const hint=t=>`<p class="hint">${icon('info')}<span>${t}</span></p>`
const links=list=>`<div class="links">${list.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.name||x.title)}</a>`).join('')}</div>`
const empty=t=>`<div class="empty">${t}</div>`
const count=n=>`<span class="count">${fmt(n)}</span>`
const color=v=>v<0?'blue':v>0?'red':''
const entry=(x,l)=>[x,l||x]
const search=(key,txt)=>`<label class="search">${icon('search')}<input type="search" data-key="${key}" aria-label="${txt}" value="${esc(S[key])}" placeholder="${txt}"></label>`
const periods=(from,to)=>range(from,to).map(y=>[y,y+'년'+(y===2026?' (잠정)':'')])
const ageOptions=[['all','준공 시기 전체'],['1990+','1990년 이후'],['2000+','2000년 이후'],...eras]
const regions=[['all','서울 전역'],...Object.keys(H.districts)]
const areaOpts=[['all','대표 면적'],['59','59㎡대'],['84','84㎡대'],['small','59㎡ 미만'],['mid','60~84㎡ 미만'],['big','85~100㎡ 미만'],['lots','100㎡ 이상'],...Array.from(new Set(C.flatMap(c=>Object.keys(c.s)))).filter(k=>k!=='59'&&k!=='84').sort((a,b)=>a-b).map(k=>[k,k+'㎡대'])]
function filters(isList=false){
 return `<div class="controls">
 <div class="years">${icon('calendar')}${isList&&S.period==='first'?'<b>첫 관측</b>':sel('a',periods(2006,S.b-1),'시작 연도')}<span>–</span>${sel('b',periods(isList&&S.period==='first'?2007:S.a+1,2026),'종료 연도')}</div>
 ${sel('region',regions,'권역') }${sel('area',areaOpts,'전용면적')}${sel('era',ageOptions,'준공 시기')}${sel('scale',scaleChoices,'단지 규모')}${sel('min',[1,3,5,10,20].map(x=>[x,'연 '+x+'건 이상']),'최소 거래 건수')}
 ${btn('reset','',icon('reset')+'초기화','ghost')}</div>${S.b===2026?hint('2026년은 12월 18일까지 확인된 잠정치입니다. 신고 지연과 해제 등으로 바뀔 수 있습니다.'):''}`
}
function scaleColor(v,lo,hi){
 if(v==null)return '#e6ebef'
 const t=lo===hi?.5:(v-lo)/(hi-lo),stops=[[202,239,228],[136,215,198],[64,185,165],[16,148,137],[4,109,110],[4,73,87]],i=Math.min(4,Math.floor(5*t))
 return 'rgb('+stops[i].map((x,k)=>Math.round(x+(t*5-i)*(stops[i+1][k]-x))).join(',')+')'
}
function geography(gs,k){
 let vals=gs.filter(t=>t.n).map(t=>t[k]),lo=Math.min(...vals),hi=Math.max(...vals)
 const offset={'강남구':[0,8],'서초구':[-4,0],'동작구':[0,-2],'금천구':[6,6],'구로구':[-20,0],'양천구':[0,12],'마포구':[0,2],'서대문구':[-8,0],'강북구':[-4,6],'성북구':[4,6],'동대문구':[-2,2],'종로구':[-4,20]}
 let groups=GEO.map(([name,x,y,path])=>{
  const g=gs.find(t=>t.name===name),v=g?.[k],shade=v==null?'#86949c':(hi===lo?.5:(v-lo)/(hi-lo))>.51?'white':'#0a3941',tip=esc(name+' · '+(g?.n?labels[k]+' '+val(k,v)+' · '+g.n+'개 단지':'비교 자료 없음'))
  let [a,b]=offset[name]||[0,0];x+=a;y+=b
  return `<g tabindex="0" role="button" aria-label="${tip}" data-tip="${tip}" data-act="gu" data-v="${name}"><path d="${path}" fill="${scaleColor(v,lo,hi)}"/><text x="${x}" y="${y-2}" fill="${shade}">${name}<tspan x="${x}" dy="17">${val(k,v)}</tspan></text></g>`
 })
 return `<div class="mapbox"><svg class="map" viewBox="-5 -6 680 535" aria-label="서울 자치구별 ${labels[k]}">${groups.join('')}<path d="${HAN}" stroke="#d9efff" stroke-width="6.2" stroke-linejoin="round" stroke-linecap="round" fill="none" pointer-events="none"/></svg></div>
 <div class="legend">${vals.length?`<span>${val(k,lo)}</span><i></i><span>${val(k,hi)}</span>`:'비교 조건을 조정해 주세요.'}<em></em>자료 없음</div>`
}
function mapView(){
 let rows=compareData(true),ok=rows.filter(x=>x.a),k=S.metric,gs=sorted(group(rows,c=>c.gu,guList).filter(g=>g.all),k,S.dir),vmax=Math.max(1,...gs.map(d=>Math.abs(d[k]||0)))
 const med=median(ok.map(t=>t[k])),gsValid=gs.filter(g=>g.n)
 return head('서울 대단지 가격 지도',`${scaleLabel()} 단지의 ${S.a}년과 ${S.b}년 실거래가를 같은 전용면적대에서 비교합니다.`,dl('gu'))+filters()+`
 <div class="pair">
 <section class="panel mapPanel">
 <div class="sectionHead"><h2>자치구별 ${k==='cagr'?'연평균 상승률':k==='draw'?'고점 대비 변동률':labels[k]}</h2>${seg('metric',[['pct','상승률'],['delta','상승액'],['cagr','연평균'],['draw','고점 대비']])}</div>
 <div class="mapstat">${S.region==='all'?'서울':S.region} 중앙값 <b>${val(k,med)}</b> <i></i> ${ok.length}개 단지 비교</div>
 ${geography(gs,k)}
 </section>
 <section class="panel ranking"><div class="sectionHead"><h2>자치구 순위 ${count(gsValid.length)}</h2>${btn('direction','',icon('sort')+(S.dir===-1?'높은 순':'낮은 순'),'ghost')}</div>
 <div class="rankrow tablehead"><span>순위</span><span>자치구</span><span>단지 수</span><span></span><span>${labels[k]}</span></div>
 <div class="ranks">${gs.map((g,i)=>btn('gu',g.name,`<span class="rankno">${g.n?i+1:'–'}</span><b>${g.name}</b><span>${g.n}</span><div class="track"><div class="${g[k]<0?'negative':''}" style="width:${100*Math.abs(g[k]||0)/vmax}%"></div></div><strong class="${color(g[k])}">${val(k,g[k])}</strong>`,'rankrow')).join('')||empty('해당하는 단지가 없습니다.')}</div>
 <div class="rankfoot">지도나 순위에서 구를 선택하면 단지별 가격을 볼 수 있습니다.</div></section></div>
 ${hint(`전체 명부 ${fmt(C.length)}곳 · 조건에 맞는 단지 ${fmt(rows.length)}곳 · 양 끝 연도 비교 가능 ${fmt(ok.length)}곳. 구별 수치는 단지별 ${k==='cagr'?'연평균 상승률':k==='draw'?'고점 대비 변동률':labels[k]}의 중앙값입니다. ${S.area==='all'?'단지마다 거래가 가장 많은 비교 가능 면적을 골랐습니다.':''} ${S.metric==='draw'?'고점은 거래 기준을 충족한 연간 중위가격 중 최댓값입니다.':''}`)}
 ${sizePanel()}${matrix(rows)}<div class="pair lower"><section class="panel"><div class="sectionHead"><h2>준공 시기별 ${labels[k]}</h2><small>${S.a}–${S.b}년</small></div>
 ${basicTable(['준공 시기','비교 단지',labels[k],k==='delta'?'상승률':'상승액'],group(rows,c=>era(c.year),eras).map(g=>[btn('cohort',g.name,g.name,'text'),g.n+'곳',val(k,g[k]),k==='delta'?pct(g.pct):won(g.delta,true)]))}</section>
 <section class="panel"><div class="sectionHead"><h2>서울 아파트 시장의 흐름</h2>${btn('nav','history','연대기 보기','text')}</div>
 <p class="minor">KB 매매가격지수 · 연평균 · 2026년 1월 = 100</p>
 ${chart([['서울',H.annual.filter(t=>t.year>=1990).map(x=>[x.year,x.apt])]],{height:166,unit:'',simple:true,event:'hy'})}</section></div>`
}
function basicTable(heads,rows,cl=''){
 return `<div class="scroll"><table class="${cl}"><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
const palette=['#007d72','#e18a35','#5863ba','#ce556c','#2d88b3','#839641']
function chart(series,o={}){
 series=series.filter(s=>s[1].length)
 if(!series.length)return empty('관측 자료가 없습니다.')
 const W=o.wide?950:580,h=o.height||240,p=53,right=W-23,hi=18,base=h-31,pts=series.flatMap(s=>s[1]),ys=pts.map(t=>t[1]),xs=pts.map(t=>t[0]),start=o.start??Math.min(...xs),end=o.end??Math.max(...xs)
 let min=Math.min(...ys),max=Math.max(...ys),pad=(max-min||Math.abs(max)||1)*.1;min-=pad;max+=pad
 const X=x=>p+(right-p)*(x-start)/(end-start||1),Y=y=>base-(base-hi)*(y-min)/(max-min)
 const show=n=>o.money?won(n):fmt(Math.round(n*10)/10)+(o.unit||'')
 let ticks=Array.from({length:o.simple?3:5},(_,i)=>min+(max-min)*i/(o.simple?2:4)),labs=range(start,end).filter(x=>x===start||x===end||x%Math.ceil((end-start)/(o.wide?11:6))===0&&x-start>(end-start)/11&&end-x>(end-start)/11)
 const pathFor=([title,values],i)=>{
  let d=values.map(([x,y],j)=>(j&&values[j-1][0]===x-1?'L':'M')+X(x)+','+Y(y)).join(' ')
  return `<path stroke="${palette[i]}" d="${d}" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`+values.map(([x,y])=>`<circle fill="${palette[i]}" stroke="white" stroke-width="1" cx="${X(x)}" cy="${Y(y)}" r="${values.length>25?2.1:4}"/>`).join('')
 }
 let yearPoints=range(start,end).map(y=>{let parts=series.map(([name,ds])=>{let t=ds.find(a=>a[0]===y);return t?name+' '+show(t[1]):''}).filter(Boolean)
 let bw=(right-p)/(end-start||1)
 return parts.length?`<rect class="hit" x="${X(y)-bw*.5}" y="${hi-6}" width="${bw}" height="${base-hi+12}" data-tip="${esc(y+'년 · '+parts.join(' / '))}" ${o.event&&y>=1990?'data-act="'+o.event+'" data-v="'+y+'"':''}/>`:''}).join('')
 return `<div class="chart ${o.wide?'wide':''}"><svg viewBox="0 0 ${W} ${h}" aria-label="${esc(series.map(s=>s[0]).join(', '))} 연도별 추이">
 ${ticks.map(n=>`<text x="${p-9}" y="${Y(n)+4}" text-anchor="end">${show(n)}</text><path d="M${p},${Y(n)}H${right}" stroke="#e3ebec" stroke-dasharray="3 3"/>`).join('')}
 ${labs.map(y=>`<text x="${X(y)}" y="${h-6}" text-anchor="middle">${y}</text>`).join('')}
 ${series.map(pathFor).join('')}${yearPoints}</svg></div>${series.length>1?`<div class="keys">${series.map(([s],i)=>`<span><i style="background:${palette[i]}"></i>${esc(s)}</span>`).join('')}</div>`:''}`
}


function bySize(){
 const base=C.filter(c=>eligible(c,500)).map(c=>metrics(c)||{c})
 return [500,0,1000].map(s=>{
  const all=base.filter(r=>fits(r.c,s)), ok=all.filter(r=>r.a)
  const middle=k=>median(ok.map(r=>r[k]))
  return {scale:s,label:scaleLabel(s),all:all.length,n:ok.length,pct:middle('pct'),delta:middle('delta'),cagr:middle('cagr'),draw:middle('draw')}
 })
}
function sizePanel(){
 return `<section class="panel sizepanel"><div class="sectionHead"><h2>단지 규모별 비교</h2>${btn('csv','size',icon('download')+'규모별 CSV','btn export')}</div>
 <p class="minor">${S.region==='all'?'서울 전역':S.region} · ${S.a}~${S.b}년 · 규모를 제외한 나머지 조건을 똑같이 적용했습니다.</p>
 ${basicTable(['단지 규모','비교 가능 / 대상','상승률','상승액','연평균 상승률','고점 대비'],bySize().map(g=>[btn('set','scale|'+g.scale,g.label,'text'+(S.scale===g.scale?' size-on':'')),fmt(g.n)+' / '+fmt(g.all)+'곳',pct(g.pct),won(g.delta,true),pct(g.cagr),pct(g.draw)]))}
 ${hint('500세대 이상은 두 규모를 합친 전체입니다. 규모를 누르면 지도와 순위가 바뀝니다. 구별·준공 시기별 구성 차이도 가격에 영향을 줍니다.')}</section>`
}
