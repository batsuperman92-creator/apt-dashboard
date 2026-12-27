'use strict';
// Supply a private, structured export via stdin. Output is sealed for the recipient.
// Neither the personal reading code nor an entire document is ever needed.
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const keys=(obj, list)=>Object.fromEntries(list.split(' ').filter(key=>obj!=null&&Object.hasOwn(obj,key)).map(key=>[key,obj[key]]));
try {
  const input=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
  const src=input.modelContent;
  const filters=keys(input.filters,'dep rent area minUnits stations schedule');
  for(const key of ['dep','rent','area']){
    if(filters[key]?.length!==2 || !filters[key].every(Number.isFinite)||filters[key][1]<filters[key][0])throw Error();
  }
  if(!Array.isArray(filters.stations)||!Number.isInteger(filters.minUnits)||!src.scanDate||!src.rev||src.version!==1)throw Error();
  const modelContent=keys(src,'maxAreaExclusive rev version scanDate');
  modelContent.page=new URL(input.page).href;
  if(!modelContent.page.startsWith('https://chatgpt.com/space/page_'))throw Error();
  modelContent.watch=src.watch.map(w=>keys(w,'name url'));
  modelContent.rows=src.rows.map(entry=>{
    const r=keys(entry,'id name dong place area dep rent floor dir bath bathRef bathUrl group station line walk year units rooms supply meta ad url complex state source stamp archive hidden event eventDate art');
    if(!r.id||!r.name)throw Error();
    r.check=keys(entry.check,'date tag text url');
    const info=input.transit?.[r.complex]||{};
    r.routes=entry.routes||info.routes;
    r.meta=r.meta||info.meta;
    if(!r.bathUrl&&r.bathRef!=='매물'&&r.area&&info.area===r.area)r.bathUrl=info.source;
    return r;
  });
  const sealed=cp.execFileSync(process.execPath,[path.join(__dirname,'seal.cjs'),'pack'],{cwd:__dirname,input:JSON.stringify({modelContent,filters}),maxBuffer:24000000});
  if(!JSON.parse(sealed).ciphertext)throw Error();
  process.stdout.write(sealed);
} catch { console.error('Export failed. Check the snapshot structure and public key.'); process.exitCode=1; }

