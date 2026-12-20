function eventWindow(date){const rows=W[date];if(!rows)return "";
 return `<details class="window"><summary>사건 전후 가격과 금리 비교</summary>
 ${basicTable(['기간','서울 매매','전국 매매','서울 전세','소비자물가','정책금리 차이'],rows)}
 ${hint(date.slice(0,7)+' 기준 월별 지수입니다. 발표·시행일이 월중에 있어 일부 변화가 먼저 반영됐을 수 있습니다. 이미 관측된 기간만 표시하며 사건의 순수 효과를 추정한 값은 아닙니다.')}</details>`
}
const testCache=new Map()
function benchmark(){
 let testResults=testCache.get(S.scale)
 if(!testResults){
  testResults=[1,3,5].map(h=>{
   let samples=C.filter(c=>fits(c)).flatMap(c=>Object.values(c.s).flatMap(s=>simulation(s,h).checks))
   const avg=k=>!samples.length?'–':(sum(samples.map(t=>t[k]))/samples.length).toFixed(1)+'%'
   return [h+'년',fmt(samples.length),avg('error'),avg('flat')]
  })
  testCache.set(S.scale,testResults)
 }
 return `<section class="panel"><h2>${scaleLabel()} 단지의 과거 검증 결과</h2>
 ${basicTable(['추정 기간','검증 사례','과거 중앙값 사용','가격 유지 가정'],testResults)}
 <p class="body">실제 가격에서 벗어난 비율의 절댓값을 평균했습니다. 숫자가 낮을수록 실제에 가까웠습니다. 각 규모의 매매 기록으로 두 방법을 따로 검증했습니다.</p>
 ${hint('매매가 연결된 단지의 모든 전용면적대에서 연 3건 이상 거래된 해를 사용했습니다. 종료 시점은 2025년까지입니다. 같은 단지의 여러 면적과 겹치는 기간을 포함해 사례가 서로 독립적이지 않습니다. 이 표에는 서울 지수 대체 추정을 넣지 않았습니다.')}</section>`
}
