function matrix(rows){
 const years=range(2006+S.step,2025),key=S.metric
 const groups=guList.map(gu=>({gu,cs:rows.filter(x=>x.c.gu===gu).map(x=>x.c)})).filter(t=>t.cs.length)
 const data=groups.map(({gu,cs})=>[gu,years.map(y=>{
  let opts={...S,a:y-S.step,b:y}
  const sample=cs.map(c=>metrics(c,'fixed',opts)).filter(Boolean)
  return {y,gu,n:sample.length,v:median(sample.map(t=>t[key]))}
 })])
 const all=data.flatMap(t=>t[1]).filter(d=>d.n),limit=Math.max(1,quant(all.map(t=>Math.abs(t.v)),.90)||1)
 const cells=(g,row)=>`<tr><td>${g}</td>${row.map(d=>{
   const {y,v,n}=d,shade=Math.min(1,Math.abs(v)/limit)
   let bg=!n?'#f2f5f6':v>=0?'rgba(212,73,52,'+(.05+shade*.65)+')':'rgba(36,110,201,'+(.05+shade*.65)+')'
   let label=g+' · '+(y-S.step)+'–'+y+'년 · '+val(key,v)+' · '+n+'곳'
   return `<td style="background:${bg}">${!n?'–':`<button aria-label="${label}" data-tip="${label}" data-act="cell" data-v="${g}|${y}">${(key==='delta'?v/10000:v).toFixed(1)}</button>`}</td>`
  }).join('')}</tr>`
 const full=all.filter(t=>t.n>=3).sort((a,b)=>b.v-a.v),a=full[0],b=full.at(-1)
 const say=d=>btn('cell',d.gu+'|'+d.y,`${d.gu} ${d.y-S.step}–${d.y}년 ${val(key,d.v)}`,'text')
 return `<section class="panel matrix"><div class="sectionHead"><h2>어느 구가 언제 가장 많이 올랐나</h2>${seg('step',[1,3,5,10].map(n=>[n,n+'년간']))}</div>
 <p class="body">${a?`비교 단지가 3곳 이상인 구간 중 ${labels[key]}이 가장 높은 곳은 ${say(a)}, 가장 낮은 곳은 ${say(b)}입니다.`.replace('연평균이','연평균 상승률이').replace('고점 대비이','고점 대비 변동률이'):'3개 단지 이상 비교할 수 있는 구간이 없습니다.'}</p>
 <details><summary>자치구·시기별 ${labels[key]} 표 펼치기 · ${key==='delta'?'억원':'%'}</summary>
 <p class="minor pad">열은 종료 연도입니다. 기간 선택과 별개로 2006~2025년 전체를 훑습니다. 위의 권역·면적·준공·세대수·거래 건수 조건을 반영합니다. 표에는 소수 표본도 포함합니다. 숫자를 누르면 비교 단지를 볼 수 있습니다.</p>
 <div class="scroll"><table class="heat"><thead><tr><th>자치구</th>${years.map(y=>'<th>'+y+'</th>').join('')}</tr></thead><tbody>${data.map(d=>cells(...d)).join('')}</tbody></table></div>
 </details></section>`
}
