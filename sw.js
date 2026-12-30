/* عامل الخدمة — يحفظ ملفات البرنامج ليفتح بدون إنترنت (البيانات تُحفظ بشكل منفصل داخل البرنامج) */
const V='legal-office-pro-v25';
const CORE=['./','./index.html','./style.css','./app.js','./icon.png','./icon-192.png','./manifest.json'];
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
const EXT=['cdn.jsdelivr.net','cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];
/* لا تُفعَّل نسخة جديدة (ولا تُحذف القديمة) إلا بعد حفظ كل الملفات الأساسية */
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{
await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
try{await c.add(LIB)}catch(err){const old=await caches.match(LIB);if(!old)throw err;await c.put(LIB,old)}
await self.skipWaiting()}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* المحفوظ أولًا (فتح فوري) مع تحديثه في الخلفية */
function localFile(e){const req=e.request;
const net=fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(async r=>{if(r.ok&&!r.redirected){const c=await caches.open(V);await c.put(req,r.clone())}return r});
e.waitUntil(net.catch(()=>{}));
return caches.match(req,{ignoreSearch:true}).then(m=>m||net.catch(async()=>(req.mode==='navigate'&&await caches.match('./index.html'))||Response.error()))}
function cacheFirst(req){return caches.match(req).then(m=>m||fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque')){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp)).catch(()=>{})}return r}))}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
if(u.origin===location.origin){e.respondWith(localFile(e));return}
if(EXT.includes(u.hostname))e.respondWith(cacheFirst(req))});

/* إشعارات الهاتف الخارجية (Web Push) */
self.addEventListener('push',e=>{
  let d={};
  try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():''}}
  const title=d.title||'⚖ جلسات ومهام المكتب';
  e.waitUntil(self.registration.showNotification(title,{
    body:d.body||'لديك جلسات أو مهام مستحقة.',
    icon:'icon-192.png',dir:'rtl',lang:'ar',
    tag:d.tag||'kb-push',renotify:true,silent:false,
    data:{url:d.url||'./#alerts'}
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const target=new URL((e.notification.data&&e.notification.data.url)||'./#alerts',self.registration.scope).href;
  e.waitUntil((async()=>{
    const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const w of wins){
      if(new URL(w.url).origin===new URL(target).origin){
        try{await w.focus()}catch(_){}
        try{w.postMessage({type:'kb-open-url',hash:new URL(target).hash})}catch(_){}
        try{if(w.navigate)await w.navigate(target)}catch(_){}
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
