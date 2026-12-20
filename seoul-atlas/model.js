'use strict';
const defaults={step:1,a:2015,b:2025,area:'all',era:'all',scale:500,min:3,region:'all',metric:'pct',dir:-1,gu:'all',query:'',only:false,type:'all',period:'fixed',sort:'pct',order:-1,limit:40}
const S={...defaults,tab:'map',pins:[],hist:'apt',span:1,hy:2002,kind:'all',from:1990,until:2025,rq:'',rg:'all',rs:'newYear',fgu:'all',fId:null,fa:null,horizon:3,adjust:0,rich:false}
const guList=GEO.map(g=>g[0]).sort(),eras=['1990년 이전','1990년대','2000년대','2010년대','2020년 이후']
const labels={pct:'상승률',delta:'상승액',cagr:'연평균',draw:'고점 대비',last:'종료 가격',vol:'거래량',year:'준공연도',households:'세대수'}
const fmt=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:1}),num=n=>n==null?'–':fmt(n),signed=n=>n>0?'+':'',pct=n=>n==null?'–':signed(n)+n.toFixed(1)+'%',won=(n,s=false)=>n==null?'–':(s?signed(n):'')+(n/10000).toFixed(2).replace(/\.?0+$/,'')+'억',val=(k,v)=>v==null?'–':['pct','cagr','draw'].includes(k)?pct(v):['last','delta'].includes(k)?won(v,k==='delta'):k==='year'?v+'년':num(v)+(k==='vol'?'건':'세대')
const quant=(arr,p=.5)=>{if(!arr.length)return null;let d=arr.slice().sort((a,b)=>a-b),t=(d.length-1)*p,l=Math.floor(t);return d[l]+(d[Math.ceil(t)]-d[l])*(t-l)}
const median=a=>quant(a), sum=a=>a.reduce((b,c)=>b+c,0), range=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i)
const normal=t=>String(t??'').replace(/[\s·()\-]/g,'').toLowerCase()
const era=y=>eras[y<1990?0:y<2000?1:y<2010?2:y<2020?3:4]
const match=(c,q)=>normal([c.gu,c.dong,c.name,c.address,...(c.aliases||[])].join(' ')).includes(normal(q))
const CPI=y=>H.annual.find(t=>t.year===y)?.cpi??H.partial.cpi
const scaleChoices=[[500,'500세대 이상'],[0,'500~999세대'],...[1000,1500,2000,3000,5000].map(x=>[x,fmt(x)+'세대 이상'])]
const scaleLabel=(s=S.scale)=>scaleChoices.find(x=>x[0]===s)?.[1]
const fits=(c,s=S.scale)=>s===0?c.households>=500&&c.households<1000:c.households>=s
const eligible=(c,scale=S.scale)=> (S.region==='all'||H.districts[S.region].includes(c.gu))&&(S.era==='all'||era(c.year)===S.era||S.era==='1990+'&&c.year>=1990||S.era==='2000+'&&c.year>=2000)&&fits(c,scale)
function metrics(c,mode='fixed',s=S){
 let best=null,score=-1
 const bySize=Object.entries(c.s)
 for(const [key,ser] of bySize){
  const size=Number(key)
  if(s.area!=='all' && !(s.area==='small'?size<59:s.area==='mid'?size>=60&&size<84:s.area==='big'?size>=85&&size<100:s.area==='lots'?size>=100:size===+s.area)) continue
  let valid=ser.filter(t=>t[2]>=s.min&&t[0]<=s.b)
  let first=mode==='first'?valid[0]:valid.find(t=>t[0]===s.a), end=valid.find(t=>t[0]===s.b)
  if(!first||!end||first[0]>=end[0])continue
  const a=first[0],b=end[0],times=valid.filter(t=>t[0]>=a),total=sum(times.map(t=>t[2]))
  const sc=(mode==='first'?(b-a)*1e8:0)+total
  if(sc<=score)continue
  let hi=Math.max(...times.map(t=>t[1])),l=first[1],r=end[1],f=r/l
  best={c,size,a,b,start:l,last:r,n1:first[2],n2:end[2],vol:total,pct:(f-1)*100,delta:r-l,cagr:(f**(1/(b-a))-1)*100,draw:(r/hi-1)*100,peak:hi,real:(f*CPI(a)/CPI(b)-1)*100,year:c.year,households:c.households}
  score=sc
 }
 return best
}
function most(s){
 let a=Object.keys(s)
 return a.sort((x,y)=>sum(s[y].map(t=>t[2]))-sum(s[x].map(t=>t[2])))[0]
}
function compareData(map=false){
 let base=C.filter(c=>eligible(c))
 if(!map)base=base.filter(c=>(S.gu==='all'||S.gu===c.gu)&&match(c,S.query)&&(S.type==='all'||c.sale===S.type))
 return base.map(c=>metrics(c,map?'fixed':S.period)||{c,year:c.year,households:c.households})
}
function group(rows,groupKey,keys){
 return keys.map(name=>{
   let sub=rows.filter(r=>groupKey(r.c)===name),ok=sub.filter(r=>r.a)
   let d={name,n:ok.length,all:sub.length}
   for(const k of ['pct','cagr','delta','last','draw','vol','real'])d[k]=median(ok.map(r=>r[k]))
   return d
 })
}
function sorted(rows,k,dir){return rows.slice().sort((x,y)=>x[k]==null?y[k]==null?0:1:y[k]==null?-1:(x[k]-y[k])*dir)}
function tableRows(){
 return sorted(compareData().filter(r=>!S.only||r.a),S.sort,S.order)
}
function historyValues(){
 return H.annual.map(p=>({y:p.year,v:S.hist==='real'?p.apt*100/p.cpi:p[S.hist]}))
}
function windows(){
 let vs=historyValues(),a=[]
 for(let v of vs){
  let old=vs.find(p=>p.y===v.y-S.span)
  if(v.y<S.from+S.span-1||v.y>S.until||!old?.v||!v.v)continue
  a.push({year:v.y,start:old.y,pct:(v.v/old.v-1)*100})
 }
 return a
}
function simulation(series,h){
 // Only data known up to each origin are used in each backtest.
 const ys=series.filter(x=>x[0]<=2025&&x[2]>=3),last=ys.at(-1),moves=[],checks=[]
 for(let end of ys){
   const origin=ys.find(t=>t[0]===end[0]-h)
   if(!origin)continue
   const past=moves.filter(t=>t.end<=origin[0]).map(t=>t.rate)
   if(past.length>=4){
    let guess=origin[1]*median(past)
    checks.push({year:end[0],price:end[1],guess,error:Math.abs(guess/end[1]-1)*100,flat:Math.abs(origin[1]/end[1]-1)*100})
   }
   moves.push({start:origin[0],end:end[0],rate:end[1]/origin[1]})
 }
 const rates=moves.map(t=>t.rate)
 return {last,moves,checks,quartiles:rates.length<4?[]:[.25,.5,.75].map(q=>quant(rates,q))}
}

