const NAME='nf-apt-dashboard-v1',base=self.registration.scope;
const files=['./','./manifest.webmanifest','./icon192.png','./icon512.png','./touch.png','./mask.png','./updates.json'];
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(NAME);await c.addAll(files);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('nf-apt-dashboard-')&&k!==NAME)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(base))return;
const key=e.request.mode==='navigate'?base:u.origin+u.pathname;
if(!files.some(f=>new URL(f,base).href===key))return;
e.respondWith((async()=>{const c=await caches.open(NAME);try{const res=await fetch(e.request,{cache:'no-cache'});if(!res.ok||res.redirected)throw Error();await c.put(key,res.clone());return res}catch{return await c.match(key)||new Response('인터넷 연결 후 다시 열어주세요.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})}})())})