/* عامل الخدمة — يحفظ ملفات البرنامج ليفتح بدون إنترنت (البيانات تُحفظ بشكل منفصل داخل البرنامج) */
const V='legal-office-pro-v10';
const CORE=['./','./index.html','./style.css','./app.js','./icon.png','./icon-192.png','./manifest.json',
'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];
const EXT=['cdn.jsdelivr.net','cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{self.skipWaiting();
e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function netFirst(req,ms){return new Promise(res=>{let done=false;const give=r=>{if(!done){done=true;res(r)}};
const fromCache=()=>caches.match(req,{ignoreSearch:true}).then(m=>m||(req.mode==='navigate'?caches.match('./index.html'):null));
const t=setTimeout(()=>fromCache().then(m=>{if(m)give(m)}),ms);
fetch(req).then(r=>{clearTimeout(t);if(r&&r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp)).catch(()=>{})}give(r)}).catch(()=>{clearTimeout(t);fromCache().then(m=>give(m||Response.error()))})})}
function cacheFirst(req){return caches.match(req).then(m=>m||fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque')){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp)).catch(()=>{})}return r}))}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
if(u.origin===location.origin){e.respondWith(netFirst(req,3500));return}
if(EXT.includes(u.hostname))e.respondWith(cacheFirst(req))});

/* إشعارات الهاتف الخارجية (Web Push) */
self.addEventListener('push',e=>{
  let d={};
  try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():''}}
  const title=d.title||'⚖ جلسات ومهام المكتب';
  e.waitUntil(self.registration.showNotification(title,{
    body:d.body||'لديك جلسات أو مهام مستحقة.',
    icon:'icon-192.png',badge:'favicon-32.png',dir:'rtl',lang:'ar',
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
