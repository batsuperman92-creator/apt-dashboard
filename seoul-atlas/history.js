const histLabels={apt:'서울 매매 · 연평균',dec:'서울 매매 · 12월',real:'서울 매매 · 실질',jeonse:'서울 전세',national:'전국 매매',house:'서울 주택종합'}
function historyView(){
 const wins=windows(),order=sorted(wins,'pct',-1),best=order[0],worst=order.at(-1)
 const year=S.hy,selVal=H.annual.find(x=>x.year===year),barMax=Math.max(1,...wins.map(w=>Math.abs(w.pct)))
 const data=historyValues().filter(t=>t.y>=S.from-1&&t.y<=S.until).map(t=>[t.y,t.v])
 const info=S.hist==='dec'?'매년 12월 지수끼리 비교합니다.':S.hist==='real'?'전국 소비자물가지수로 나눈 연평균 값입니다.':'월별 지수의 연평균끼리 비교합니다.'
 const summ=w=>w?`${w.start}–${w.year}년`:'–'
 return head('시장 연대기','1990년 이후 집값의 변곡점과 정책·금융·공급·국제 사건을 함께 살펴봅니다.',dl('history'))+`
 <div class="controls">${sel('hist',Object.entries(histLabels),'지수 선택')}${sel('from',periods(1990,S.until-S.span+1),'첫 변동 연도')}<span>–</span>${sel('until',periods(S.from+S.span-1,2025),'마지막 연도')}${seg('span',[1,3,5,10].map(n=>[n,n+'년 변동률']))}</div>
 <section class="panel hist">
 <div class="sectionHead"><h2>${histLabels[S.hist]} 지수</h2><small>KB부동산 · 전체 규모</small></div>
 <p class="body">${info} ${S.from-1}년을 첫 기준으로 ${S.span}년간의 누적 등락률을 비교합니다. 대단지 이외의 표본도 포함합니다.</p>
 ${chips([['변동률이 가장 높은 구간',btn('hy',best?.year,'<span class="'+color(best?.pct)+'">'+pct(best?.pct)+'</span>','text'),summ(best)],['변동률이 가장 낮은 구간',btn('hy',worst?.year,'<span class="'+color(worst?.pct)+'">'+pct(worst?.pct)+'</span>','text'),summ(worst)],['전체 구간 누적',pct((data.at(-1)[1]/historyValues().find(t=>t.y===S.from-1).v-1)*100),(S.from-1)+'–'+S.until+'년']])}
 <div class="bars">${wins.map(w=>`<button data-act="hy" data-v="${w.year}" class="${w.year===year?'chosen':''}" data-tip="${summ(w)} · ${pct(w.pct)}" aria-label="${summ(w)} ${pct(w.pct)}"><i class="${w.pct>=0?'pos':'neg'}" style="height:${Math.max(1,Math.abs(w.pct)/barMax*46)}%"></i><span>${wins.length<17||w.year%2===0?w.year:''}</span></button>`).join('')}</div>
 <p class="minor">막대를 누르면 마지막 해의 사건을 볼 수 있습니다. 2026년은 집계 중이라 구간 순위에서 뺐습니다.</p>
 <details><summary>지수 추이와 전체 구간 순위</summary>${chart([[histLabels[S.hist],data]],{wide:true,event:'hy'})}${basicTable(['구간','변동률','순위'],order.map((w,i)=>[btn('hy',w.year,summ(w),'text'),pct(w.pct),i+1]))}</details></section>
 <div id="yeardetail" class="pair historyPair">
 <section class="panel"><div class="sectionHead"><h2>${year}년의 서울 아파트</h2>${sel('hy',periods(1990,2026),'사건 연도')}</div>
 ${selVal?basicTable(['지표','전년 대비 / 금리 수준'],[['매매 · 연평균',pct(selVal.yoy)],['매매 · 12월',pct(selVal.decYoy)],['실질 매매 · 연평균',pct(selVal.realYoy)],['전세 · 연평균',pct(selVal.jeonseYoy)],['소비자물가 · 전국',pct(selVal.inflation)],['연말 정책금리 수준',selVal.baseRate==null?'–':selVal.baseRate+'%']]):basicTable(['지표','잠정'],[['1~11월 매매 · 전년 동기 대비',pct(H.partial.sameMonthsYoy)],['11월 매매 · 전년 동월 대비',pct(H.partial.latestYoy)],['11월 정책금리',H.partial.baseRate+'%']])}
 ${hint('연중 방향이 바뀌면 연평균과 연말 수치가 다릅니다. 2022년 서울 매매지수는 연평균으로 6.5% 올랐지만 12월끼리 비교하면 3.0% 내렸습니다.')}
 ${year>=2007?btn('toMap',year,year+'년 대단지 지도 보기','btn'):''}
 </section><section class="panel"><div class="sectionHead"><h2>그해의 정책과 사건</h2><small>${year}년</small></div>${E.filter(e=>+e.date.slice(0,4)===year).map(eventCard).join('')}</section></div>
 <section class="panel"><div class="sectionHead"><h2>권역별 실거래가격지수</h2><small>한국부동산원 · 2026년 6월 = 100</small></div>
 ${chart(['서울',...Object.keys(H.districts)].map(k=>[k,H.actual.filter(x=>x.month.endsWith('-12')||x.month==='2026-09').map(x=>[+x.month.slice(0,4),x[k]])]),{wide:true})}
 ${hint('매년 12월과 2026년 9월의 반복매매 지수입니다. 전체 규모 아파트를 대상으로 하며 서울 대단지 중위가격과는 표본이 다르고 산식도 다릅니다.')}
 <details><summary>최근 1년 25개 구 조사 지수 순위 · 2025년 11월~2026년 11월</summary><p class="body">${D.note}</p>
 ${basicTable(['자치구','2025년 11월','2026년 11월','변동률'],guList.map(g=>[g,D.series.at(0)[g],D.series.at(-1)[g]]).sort((a,b)=>b[2]/b[1]-a[2]/a[1]).map(([g,a,b])=>[g,a,b,pct((b/a-1)*100)]))}</details>
 </section>
 <section class="panel"><div class="sectionHead"><h2>사건 자료실 ${count(E.length)}</h2>${sel('kind',[['all','모든 분야'],'정책','금융','공급','국제'],'사건 분류')}</div>
 ${E.filter(e=>S.kind==='all'||e.kind===S.kind).map(e=>`<details><summary>${e.date}　${esc(e.title)}</summary>${eventCard(e)}</details>`).join('')}
 <details><summary>한국은행 정책금리 변경 일지</summary><p>2008년 2월까지 콜금리 목표, 이후 한국은행 기준금리</p>${basicTable(['날짜','연 금리'],T.slice().reverse().map(t=>[t.date,t.rate+'%']))}</details></section>`
}
function eventCard(e){
 return `<article><span class="tag">${e.kind}</span> <small>${e.date}</small><h3>${esc(e.title)}</h3>
 <p>${esc(e.summary)}</p><p><b>가격에 미칠 수 있는 영향</b>　${esc(e.mechanism)}</p><p class="minor"><b>함께 볼 점</b>　${esc(e.caveat)}</p>${eventWindow(e.date)}${links(e.sources)}</article>`
}
function rebuildRows(){
 return sorted(R.map((r,i)=>({...r,i,gain:r.oldUnits?r.newUnits-r.oldUnits:null})).filter(r=>(S.rg==='all'||r.gu===S.rg)&&normal(r.before+r.after+r.dong).includes(normal(S.rq))),S.rs,-1)
}
function rebuildView(){
 let rows=rebuildRows(),ok=rows.filter(r=>r.oldUnits)
 return head('재건축 전과 후',`서울 ${new Set(R.map(r=>r.gu)).size}개 구의 재건축 ${R.length}개 사례입니다. 종전 단지와 신축 단지 모두 매매 기록이 있는 곳은 ${STAT.both}곳입니다.`,dl('rebuild'))+`
 <section class="panel"><div class="row wrap">${search('rq','종전·신축 단지명 또는 동')}${sel('rg',[['all','전체 자치구'],...Array.from(new Set(R.map(t=>t.gu))).sort()],'자치구')}${sel('rs',[['newYear','최근 준공 순'],['gain','순증 많은 순'],['durationMonths','사업 기간 긴 순'],['newUnits','신축 규모 순']],'정렬 기준')}</div>
 ${chips([['선택한 사례',rows.length+'곳','이름을 누르면 사업 이력 표시'],['순증 세대수',ok.length?num(sum(ok.map(t=>t.gain)))+'세대':'–','종전 규모 확인 '+ok.length+'곳 합계'],['사업 기간 중앙값',rows.length?fmt(median(rows.map(r=>r.durationMonths)))+'개월':'–','사업시행인가부터 준공 등까지']])}
 ${basicTable(['신축 단지','종전 단지','종전 세대','신축 세대','순증','준공 등','사업 기간'],rows.map(r=>[btn('rebdetail',r.i,r.after,'name')+'<small>'+r.gu+' '+r.dong+'</small>',esc(r.before),num(r.oldUnits),num(r.newUnits),r.gain==null?'–':signed(r.gain)+num(r.gain),r.newYear+'년',r.durationMonths+'개월']))}${!rows.length?empty('일치하는 사업이 없습니다.'):''}
 ${hint('재건축 사례는 현행 관리 명부와 별도로 조사했습니다. 사업별 부분준공·사용승인과 실제 입주 시점이 다를 수 있습니다.')}</section>`
}
function rebdetail(i){
 let r=R[i];S.ri=i
 function part(key,label){
  let s=r[key],a=most(s)
  return `<div class="sectionHead"><h3>${label} · ${key==='old'?r.before:r.after}</h3>${a?sel(key,areas(s),'전용면적대','',a):''}</div><div id="${key}chart">${rebGraph(s,a)}</div>`
 }
 openDialog(`<div class="minor">${r.gu} · ${r.dong} · ${r.basis}</div><h2 id="dTitle">${r.before}에서 ${r.after}까지</h2><p class="body">${esc(r.description)}</p>
 ${chips([['종전',r.oldUnits?num(r.oldUnits)+'세대':'미확인',r.oldYear?r.oldYear+'년 건립':''],['신축',num(r.newUnits)+'세대',r.newYear+'년 '+r.basis],['순증',r.oldUnits?num(r.newUnits-r.oldUnits)+'세대':'미확인',r.oldUnits?pct((r.newUnits/r.oldUnits-1)*100):'']])}
 ${basicTable(['사업시행인가','착공',r.basis,'사업 기간'],[[r.approved||'–',r.started||'–',r.end||'–',r.durationMonths+'개월']])}
 ${hint('철거 전후의 면적과 권리, 추가 분담금, 이주비가 달라 가격 차이를 조합원 수익률로 환산할 수 없습니다. '+r.matchNote)}
 ${part('old','종전 거래')}${part('fresh','신축 거래')}${links(r.sources)}`)
}
function rebGraph(s,a){
 return !a?empty('확인된 매매 기록이 없습니다.'):chart([[a+'㎡대',s[a]]],{money:true,height:170})+`<details><summary>연간 기록과 거래 건수</summary>${seriesTable(s,a)}</details>`
}

