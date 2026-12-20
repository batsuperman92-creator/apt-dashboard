function futureView(){
 let cs=C.filter(x=>fits(x)&&Object.keys(x.s).length&&(S.fgu==='all'||x.gu===S.fgu))
 let c=cs.find(x=>x.id===S.fId)||cs.find(t=>t.name==='목동7단지')||cs[0]
 if(!c)return head('미래 시나리오','')+empty('이 조건에 맞는 매매 자료가 없습니다.')+sel('scale',scaleChoices,'단지 규모')+sel('fgu',[['all','모든 자치구'],...guList],'자치구')
 S.fId=c.id;S.fa=c.s[S.fa]?S.fa:most(c.s)
 const ds=c.s[S.fa],h=S.horizon,sim=simulation(ds,h),base=ds.filter(t=>t[0]>=2025&&t[2]>=3).at(-1)
 let broad=sim.moves.length<4||S.rich,chosen=broad?simulation(H.annual.filter(x=>x.year>=1990).map(x=>[x.year,x.apt,3]),h):sim
 let {quartiles,moves,checks}=chosen
 let controls=`<div class="controls">${sel('scale',scaleChoices,'단지 규모')}${sel('fgu',[['all','모든 자치구'],...guList],'자치구')}${sel('fId',cs.map(t=>[t.id,t.name+' · '+t.gu]),'대상 단지','fSelect')}${sel('fa',areas(c.s),'전용면적대')}${seg('horizon',[1,3,5].map(n=>[n,'기준 연도 +'+n+'년']))}</div>`
 let intro=head('미래 시나리오','과거 가격이 움직였던 범위를 최근 실거래가에 적용해 세 가지 경우를 비교합니다.')
 if(!base)return intro+controls+`<section class="panel"><h2>기준 가격이 부족합니다</h2><p class="body">2025년 또는 2026년에 3건 이상의 거래가 있는 면적만 계산합니다. 이 단지의 다른 면적을 선택하면 해당 면적의 표본을 확인할 수 있습니다.</p>${btn('detail',c.id,'거래 이력 보기')}</section>${benchmark()}`
 const [year,v,n]=base, adjusted=r=>Math.max(0,r+S.adjust/100)
 let ma=checks.length?sum(checks.map(t=>t.error))/checks.length:null,flat=checks.length?sum(checks.map(t=>t.flat))/checks.length:null
 const typ=broad?'서울 아파트 매매지수':'선택 단지·면적'
 return intro+controls+`<section class="panel">
 <div class="sectionHead"><h2>${esc(c.name)} · ${fmt(c.households)}세대 · 전용 ${S.fa}㎡대</h2>${btn('detail',c.id,'매매 기록 보기','text')}</div>
 <p class="body">기준 가격은 ${year}년${year===2026?' 잠정':''} 거래 ${n}건의 중앙값 <b>${won(v)}원</b>입니다. ${year+h}년의 연간 중위가격을 가정합니다. ${year+h===2026?'올해 표본이 부족해 지난해 기준으로 올해 가격을 추정합니다.':''}</p>
 <div class="row wrap pad">${seg('rich',[[false,'같은 단지 이력'],[true,'서울 시장 이력']])}<span class="minor">${typ} · ${h}년 구간 ${moves.length}개</span></div>
 ${!S.rich&&broad?hint('같은 면적에서 확인한 구간이 '+sim.moves.length+'개뿐이어서 서울 전체 KB 매매지수로 대체했습니다. 개별 단지의 특성은 반영되지 않습니다.'):''}
 <div class="scenario">${quartiles.map((r,i)=>`<div><span>${['하위 25% 지점','중앙값','상위 25% 지점'][i]}</span><strong>${won(v*adjusted(r))}원</strong><p>${pct((adjusted(r)-1)*100)}　${won(v*(adjusted(r)-1),true)}원</p></div>`).join('')}</div>
 <div class="slider"><label for="adjust">누적 변동률 조정 <b>${signed(S.adjust)+S.adjust}%p</b></label><input id="adjust" type="range" aria-label="누적 변동률 가감" min="-30" max="30" step="1" value="${S.adjust}">${btn('set','adjust|0','원래대로','text')}</div>
 ${hint('선택한 기간 전체에 대한 가정입니다. 가령 누적 상승률 10%에 −5%포인트를 적용하면 5%가 됩니다. 세 값은 과거 관측치의 분위수이며, 미래 가격이 이 범위에 들어올 확률은 알 수 없습니다.')}
 </section>
 <div class="pair lower"><section class="panel"><h2>과거에도 잘 맞았을까</h2>
 <p class="body">${typ}에서 각 시작 시점까지 관측한 ${h}년 변동률의 중앙값으로 이후 값을 추정했습니다. 과거 구간 4개가 쌓인 뒤부터 검증합니다.</p>
 ${checks.length?chips([['평균 절대비율 오차',ma.toFixed(1)+'%','과거 중앙값 사용'],['가격 고정 시 오차',flat.toFixed(1)+'%','시작 가격 유지'],['검증한 구간',checks.length+'개',checks[0].year+'–'+checks.at(-1).year+'년']])+`<p class="body">${ma>=flat?'이 표본에서는 가격을 그대로 유지한다고 가정했을 때 오차가 더 작거나 같았습니다.':'이 표본에서는 과거 중앙값을 쓴 추정의 오차가 더 작았습니다.'} 조정치를 더하기 전 결과입니다.</p>`+basicTable(['종료 연도','추정','실제','절대비율 오차'],checks.slice().reverse().map(t=>[t.year,broad?num(t.guess):won(t.guess),broad?num(t.price):won(t.price),t.error.toFixed(1)+'%'])):empty('검증용 과거 구간이 충분하지 않습니다.')}
 </section><section class="panel"><h2>산출에 쓴 과거 구간</h2>
 <p class="body">거래가 끝난 2025년까지의 기록입니다. 구간이 서로 겹치며 금리나 공급 변화가 같다는 보장은 없습니다.</p>
 ${basicTable(['시작','종료','누적 변동률'],moves.slice().reverse().map(t=>[t.start,t.end,pct((t.rate-1)*100)]))}
 </section></div>${benchmark()}${hint('세금·대출이자·거래비용·재건축 분담금은 제외한 명목가격입니다. 현재 남아 있는 단지로 계산해 생존 편향이 있고 투자 판단을 위한 확정 전망으로 쓸 수 없습니다.')}`
}
function aboutView(){
 const urls=[['국토교통부 공동주택 기본 정보','https://www.data.go.kr/data/15058453/openapi.do'],['K-apt 10월 6일 명부 사본','https://github.com/mookyol/seoul-apt/blob/c06b4e14e9658b9b922db46794e9b09d613db780/data/kapt.csv'],['서울시 공동주택 정보','https://data.seoul.go.kr/dataList/OA-15818/S/1/datasetView.do'],['한국부동산원 공시자료','https://www.data.go.kr/data/15106861/fileData.do'],['국토부 실거래 공개 안내','https://rt.molit.go.kr/pt/info/info.do'],['국토부 아파트 매매 실거래가 상세 자료','https://www.data.go.kr/data/15126468/openapi.do'],['매매 사본 · 2006.01~2026.11','https://github.com/kr-ratings/apt-watch/tree/bab591c0ce281e2fd74f44556d8c1279f2494a7f/cache/rt'],['매매 사본 · 2026.12 및 거래코드 명부','https://github.com/mookyol/seoul-apt/tree/889478b2b99b873d8686e320ed267ed8419bdb7b/data'],['서울 자치구 경계 · 통계청 2013, Lucy Park, Apache 2.0, 단순화·투영 변경','https://github.com/southkorea/seoul-maps'],['Pretendard 서체 · 길형진','Pretendard-LICENSE.txt']].map(([name,url])=>({name,url}))
 return head('자료와 방법','2026년 12월 20일에 구성한 고정 자료입니다. 지표마다 최종 관측 시점은 다릅니다.',dl('roster'))+`
 <section class="panel prose"><h2>서울의 어떤 단지를 담았나</h2>
 ${chips([['K-apt 500세대 이상',fmt(C.length)+'곳',num(sum(C.map(c=>c.households)))+'세대'],['매매 연결',STAT.linked+'곳',num(STAT.rows)+'건'],['분석 원본',num(STAT.all)+'건','2006년 1월~2026년 12월']])}
 <p>국토교통부 공동주택관리정보시스템(K-apt)의 2026년 10월 6일 서울 명부 사본 3404곳 중 관리코드별 500세대 이상인 아파트와 주상복합을 담았습니다. 500~999세대 ${fmt(C.length-420)}곳과 기존 1000세대 이상 420곳입니다. ${[...new Set(C.map(c=>c.sale))].map(k=>k+' '+C.filter(c=>c.sale===k).length+'곳').join(', ')}입니다. 연립주택과 도시형생활주택은 제외했습니다. 도심권은 종로구·중구·용산구입니다.</p>
 <p>임대 전용 단지와 관사는 명부에만 포함합니다. 분양·혼합 단지 중 ${C.filter(c=>['분양','혼합'].includes(c.sale)&&!Object.keys(c.s).length).length}곳은 매매 기록을 연결하지 못했습니다. 명부 이후 입주했거나 관리코드가 나뉜 ${X.length}개 사례는 단지 탐색 하단에서 따로 확인할 수 있습니다.</p>
 <p>과거에 철거된 대단지나 아직 등록되지 않은 신축까지 망라한 목록은 아닙니다. 과거 순위는 지금 남아 있는 단지만 비교하는 한계가 있습니다. 재건축 ${R.length}곳은 별도 조사 사례입니다.</p>
 ${basicTable(['단지 규모','명부','세대수 합계','매매 연결','거래 건수'],[500,0,1000].map(s=>{const set=C.filter(c=>fits(c,s));return [scaleLabel(s),num(set.length),num(sum(set.map(c=>c.households))),num(set.filter(c=>Object.keys(c.s).length).length),num(sum(set.flatMap(c=>Object.values(c.s).flat().map(t=>t[2]))))]}))}
 <details><summary>분양·혼합 중 매매 미연결 단지</summary><p>${C.filter(c=>['분양','혼합'].includes(c.sale)&&!Object.keys(c.s).length).map(c=>c.gu+' '+esc(c.name)).join(', ')}</p></details>
 <p>세대수는 K-apt 관리대장 기준입니다. 예를 들어 서대문구 더스타일하우스디센트럴은 관리대장 511세대와 <a target="_blank" rel="noopener" href="https://soco.seoul.go.kr/youth/pgm/home/yohome/view.do?homeCode=20000352&amp;menuNo=400002">서울시 청년안심주택 모집 기준 499세대</a>가 다릅니다. 임대 전용이라 가격 비교에는 들어가지 않습니다.</p>
 <h2>가격은 어떻게 비교하나</h2>
 <p>국토교통부 실거래 공개 API를 수집한 공개 사본을 이용했습니다. 현재 명부와 거래코드를 구·동·주소·명칭·연도 등으로 대조하고 사용승인 월 이전 매매와 해제 표시 거래를 제외했습니다. 같은 날 같은 동·층·면적·금액의 거래가 하나로 정리된 경우가 있어 건수는 분석용 기록 수입니다. 2026년은 12월 18일 계약분까지 일부만 담았습니다.</p>
 <p>2016년 1월~2026년 11월의 두 수집본을 월·코드·면적·층·가격으로 대조했습니다. 기본본 72만8491건 중 72만8306건이 일치했습니다. 두 사본은 같은 API에서 나왔고, 초기 10년은 별도 교차검증을 하지 못했습니다. 신고 정정과 해제, 특수거래, 매칭 오류가 남을 수 있어 기사에 인용할 숫자는 원자료 재확인이 필요합니다.</p>
 <p>전용면적의 정수 부분이 같은 거래를 묶습니다. 84㎡대는 84㎡ 이상 85㎡ 미만입니다. 각 연도에 최소 건수를 채운 면적 중 양 끝 연도에 모두 거래된 면적을 고르고, 기간 중 유효 거래 합계가 가장 큰 면적을 씁니다. 첫 거래부터 비교할 때는 유효 관측 기간이 가장 긴 면적을 우선합니다. 동·층·향·수리 상태와 세부 평면은 통제하지 못합니다.</p>
 <p>가격은 명목 매매금액의 연간 중앙값입니다. 구와 준공 시기별로는 단지마다 한 표씩 반영해 지표의 중앙값을 냅니다. 표본이 적으면 한두 건이 순위를 바꿀 수 있습니다. 면적별 상세표는 1건부터 공개하므로 특수 거래나 신고 오류가 최저가와 최고가에 반영될 수 있습니다.</p>
 ${basicTable(['지표','계산'],[['상승률','(종료 가격 ÷ 시작 가격 − 1) × 100'],['상승액','종료 가격 − 시작 가격'],['연평균','((종료 가격 ÷ 시작 가격)^(1 ÷ 경과 연수) − 1) × 100'],['고점 대비','(종료 가격 ÷ 유효 연간 중위가격 최댓값 − 1) × 100']])}
 <h2>장기 통계와 해석</h2><p>1990년대 서울 단지별 실거래는 제공하지 않습니다. KB부동산의 월간 매매·전세 지수와 한국은행 ECOS 공개 사본을 사용해 1990년 이후 흐름을 살폈습니다. 1년 등락률은 직전 연도와 비교하며 연평균과 12월 기준을 구분했습니다. 실질 지수는 매매지수를 전국 소비자물가지수로 나눈 뒤 100을 곱했습니다.</p>
 <p>한국부동산원의 5개 권역 반복매매 지수와 25개 구 조사 지수는 별도 통계입니다. 권역 자료 중 서울 전체의 일부 과거 수치가 다른 재게시본과 0.1~0.4포인트 달라 ECOS 사본 하나로 통일했습니다. 금리는 2008년 2월까지 콜금리 목표입니다. 사건과 가격 변화의 시점이 가깝다는 사실만으로 인과를 단정할 수 없습니다.</p>
 <h2>원자료와 공개 사본</h2>${links([...urls,...H.sources,...D.sources])}<p>정책·경제 사건 ${E.length}건과 재건축 ${R.length}건의 출처는 각 사례에 연결했습니다. 지도는 통계청 2013년 자치구 경계로 제작해 현재의 세부 경계와 다를 수 있습니다.</p></section>`
}

