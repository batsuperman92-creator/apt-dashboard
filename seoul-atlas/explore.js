function pinButton(c){
 let active=S.pins.includes(c.id)
 return btn('pin',c.id,icon(active?'check':'pin')+'<span class="sr">'+(active?'비교 해제':'비교 추가')+'</span>',active?'pin active':'pin')
}
function listView(){
 const rows=tableRows(),n=rows.filter(x=>x.a).length
 let options=guList.filter(g=>S.region==='all'||H.districts[S.region].includes(g))
 const keys=['last','pct','delta','cagr','draw','vol','year','households']
 const tr=rows.slice(0,S.limit).map((r,i)=>{
  let c=r.c
  let no=c.sale==='사택 및 관사 등'?'사택·관사':c.sale==='임대'?'임대 전용':!Object.keys(c.s).length?'매매 미관측':c.year>S.b?'준공 전':S.period==='fixed'&&c.year>S.a?'비교 중 준공':'조건 미충족'
  return `<tr><td>${pinButton(c)}</td><td>${btn('detail',c.id,esc(c.name),'name')}<small>${c.gu} ${c.dong} · ${num(c.households)}세대 · ${esc(c.sale)}</small></td>
 <td>${r.a?r.size+'㎡대':'–'}</td><td>${r.a?won(r.start)+'<small>'+r.a+'년 · '+r.n1+'건</small>':no}</td>
 ${keys.map(k=>`<td class="${['pct','delta','cagr','draw'].includes(k)?color(r[k]):''}">${val(k,r[k])}${k==='last'&&r.a?'<small>'+S.b+'년 · '+r.n2+'건</small>':''}</td>`).join('')}</tr>`
 }).join('')
 return head('단지 탐색','단지명을 누르면 전용면적대별 매매 기록과 연간 가격 범위를 볼 수 있습니다.',dl('complex'))+filters(true)+`
 <section class="panel listing">
 <div class="row wrap">${search('query','단지명 · 법정동 검색')}${sel('gu',[['all','모든 자치구'],...options],'자치구')}${sel('type',[['all','분양 유형 전체'],'분양','혼합','임대',...new Set(C.map(c=>c.sale).filter(v=>!['분양','혼합','임대'].includes(v)))],'분양 유형')}
 ${seg('period',[['fixed','기간 고정'],['first','첫 거래부터']])}
 <label class="check"><input type="checkbox" data-key="only" ${S.only?'checked':''}>비교 가능만</label>
 </div>
 ${S.period==='first'?hint('면적별로 최소 거래 건수를 채운 첫해를 찾고, 관측 기간이 가장 긴 면적을 선택합니다. 단지마다 시작 연도가 다르므로 연평균 상승률도 함께 보세요.'):''}
 <div class="sectionHead"><h2>${S.gu==='all'?'단지 목록':S.gu} ${count(rows.length)}</h2><div class="row"><span class="minor">비교 가능 ${n}곳</span>${sel('sort',keys.map(k=>[k,labels[k]]),'정렬 기준')}${btn('order','',icon('sort')+(S.order===-1?'높은 순':'낮은 순'),'ghost')}</div></div>
 ${pinCompare()}
 <div class="scroll"><table class="complex"><thead><tr><th>비교</th><th>단지명</th><th>전용</th><th>시작 가격</th>${keys.map(k=>`<th>${btn('sort',k,labels[k]+(S.sort===k?(S.order===1?' ▴':' ▾'):''),'text')}</th>`).join('')}</tr></thead><tbody>${tr}</tbody></table></div>
 ${!rows.length?empty(S.query&&X.some(c=>match(c,S.query)&&(S.gu==='all'||S.gu===c.gu))?'아래 별도 참고 목록에서 검색 결과를 볼 수 있습니다.':'검색어나 비교 조건을 바꿔 보세요.'):rows.length>S.limit?btn('more','','40곳 더 보기 · '+S.limit+' / '+rows.length,'btn more'):''}
 ${hint('거래량은 선정한 면적에서 연간 최소 건수를 충족한 해의 합입니다. 매매가 없는 단지도 명부에 포함합니다. 가격 단위는 억원입니다.')}
 </section>${exceptionsView()}`
}
function pinCompare(){
 if(!S.pins.length)return '<p class="minor pad">비교 표시를 누르면 최대 4개 단지의 가격선을 겹쳐 볼 수 있습니다.</p>'
 const set=S.pins.map(i=>C.find(x=>x.id===i)),series=set.map(c=>{
  let a=metrics(c,S.period)?.size??(S.area==='all'?most(c.s):Object.keys(c.s).find(k=>metrics({...c,s:{[k]:c.s[k]}},S.period,{...S,min:1})))
  return [c.name+' '+(a?a+'㎡대':'(자료 없음)'),(c.s[a]||[]).filter(t=>t[0]<=S.b&&(S.period==='first'||t[0]>=S.a)&&t[2]>=S.min)]
 })
 return `<div class="pinbox"><div class="row wrap">${set.map(c=>btn('pin',c.id,esc(c.name)+icon('close'),'btn')).join('')}${btn('unpin','','비교 취소','text')}</div>
 ${chart(series,{money:true,height:218,wide:true})}${hint('단지별 선택 면적의 연간 중위가격입니다. 거래 기준을 채우지 못한 해는 선이 끊깁니다.')}</div>`
}
function exceptionsView(){
 if(!X.length)return ''
 const set=X.filter(c=>(S.gu==='all'||c.gu===S.gu)&&match(c,S.query))
 return `<details class="panel" ${S.query&&set.length?'open':''}><summary>별도 참고 · 신축과 분리 관리 사례 ${set.length}곳</summary><p class="body">분리 관리 단지는 관리코드별로 500세대 이상인 부분만 본 통계에 넣었습니다. 합산 규모는 참고용이며 순위에 중복 집계하지 않습니다. 자치구와 검색어만 적용합니다.</p>
 ${set.map(x=>`<details ${set.length===1?'open':''}><summary>${esc(x.name)} · ${x.gu}</summary><article><h3>${esc(x.name)} · ${num(x.households)}세대</h3><p>${x.gu} ${x.dong} · ${esc(x.kind)} · ${esc(x.note)}${x.included?.length?' 본 통계에 포함된 관리단지 '+x.included.map(t=>esc(t)).join(', ')+'.':''}</p>${typeof x.source==='string'&&x.source.startsWith('http')?links([{name:'확인 자료',url:x.source},...(x.press?[{name:'입주 현장 보도',url:x.press}]:[])]):''}</article></details>`).join('')}</details>`
}
function openDialog(body){
 $('#detail').innerHTML=`<div class="dialogtop">${btn('close','',icon('close')+'<span class="sr">닫기</span>','ghost')}</div>`+body
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function seriesTable(s,a){
 let ds=s[a]||[]
 if(!ds.length)return empty('이 면적의 매매 관측값이 없습니다.')
 return basicTable(['계약연도','중위가격','전년 대비','거래 건수','최저가','최고가'],ds.slice().reverse().map(([y,v,n,l,h])=>{
 let prev=ds.find(t=>t[0]===y-1),p=prev&&y!==2026?(v/prev[1]-1)*100:null
 return [btn('hy',y,y+'년'+(y===2026?' 잠정':''),'text'),won(v),`<span class="${color(p)}">${pct(p)}</span>`,num(n),won(l),won(h)]
 }))
}
const areas=s=>Object.keys(s).map(k=>[k,k+'㎡대 · '+fmt(sum(s[k].map(t=>t[2])))+'건'])
function detail(id,a){
 let c=C.find(t=>t.id===id),r=metrics(c,S.period)
 a=a??r?.size??most(c.s)
 S.detailId=id;S.detailArea=a
 const ys=c.s[a]||[],l=ys.at(-1),f=ys[0],pk=ys.length?Math.max(...ys.map(p=>p[1])):0
 const rec=R.find(x=>x.gu===c.gu&&(normal(c.name).includes(normal(x.after))||normal(x.after)===normal(c.name).replace('아파트','')))
 openDialog(`<div class="minor">${c.gu} · ${c.dong} · ${c.category}</div><h2 id="dTitle">${esc(c.name)}</h2><p class="body">${esc(c.address||c.jibun)}</p>
 ${chips([['세대수',num(c.households)+'세대',c.sale],['사용승인',c.year+'년',c.approval],['동 수',c.buildings?c.buildings+'개 동':'–',c.maxFloor?'최고 '+c.maxFloor+'층':'']])}
 <div class="row wrap pad">${pinButton(c)}${ys.length?btn('fDetail','',icon('chart')+'미래 시나리오','btn primary')+dl('detail'):''}${rec?btn('rebdetail',R.indexOf(rec),'재건축 이력'):''}</div>
 ${ys.length?`<div class="sectionHead"><h3>면적별 매매 기록</h3>${sel('detailArea',areas(c.s),'전용면적대','',a)}</div>
 <p class="body">전용 ${a}㎡ 이상 ${+a+1}㎡ 미만 · ${f[0]}년 첫 관측 · ${l[0]}년${l[0]===2026?' 잠정':''} 중위가격 <b>${won(l[1])}원</b></p>
 ${chart([[a+'㎡대',ys]],{money:true,event:'hy'})}
 ${hint('연간 거래 1건부터 표시한 전체 이력입니다. 연간 중위가격의 고점은 '+won(pk)+'원입니다. 최저·최고가는 특수 거래나 신고 오류의 영향을 받을 수 있습니다. 연도를 누르면 그해 시장 배경을 볼 수 있습니다.')}
 ${seriesTable(c.s,a)}`:empty(c.sale==='임대'?'임대 전용으로 매매 비교에서 제외했습니다.':'사용승인 이후 연결된 매매 거래가 없습니다.')}
 <p class="minor pad">K-apt ${c.id} · 매매 단지코드 ${c.tradeIds.join(', ')||'없음'}</p>`)
}

