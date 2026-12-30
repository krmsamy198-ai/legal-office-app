/* ===== KB-ADD-A: إضافات — نوافذ التأكيد، قفل التطبيق، العمل دون إنترنت، تحميل خطوط الطباعة لاحقًا ===== */
let OFFLINE=false,offS='',offRev=0,kbLastLoad=Date.now();
const kbEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---- خطوط الطباعة: تُحمَّل بعد فتح البرنامج بثوانٍ (لا تؤخر الفتح) ---- */
let kbPF=0;
function kbPrintFonts(){if(kbPF)return;kbPF=1;const l=document.createElement('link');l.rel='stylesheet';
l.href='https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&family=Katibeh&family=Aref+Ruqaa:wght@400;700&family=Amiri:wght@400;700&display=swap';
l.onload=()=>{if(document.fonts&&document.fonts.load)['400 24px Katibeh','700 24px "Aref Ruqaa"','400 16px Amiri'].forEach(f=>{try{document.fonts.load(f,'عقد')}catch(e){}})};
l.onerror=()=>{kbPF=0};document.head.appendChild(l)}
function kbFontsLater(){setTimeout(()=>{(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>kbPrintFonts(),{timeout:6000})},3000)}
window.addEventListener('beforeprint',()=>{try{kbPrintFonts()}catch(e){}});

/* ---- نافذة عامة + نافذة تأكيد بتصميم البرنامج (بديل confirm القديمة) ---- */
function kbDlg(html,opt){opt=opt||{};const prev=document.activeElement;
const o=document.createElement('div');o.className='kbcf';
o.innerHTML='<div class="kbcb" role="'+(opt.role||'dialog')+'" aria-modal="true" tabindex="-1">'+html+'</div>';
document.body.appendChild(o);const box=o.firstChild;
const kd=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();if(opt.onEsc)opt.onEsc();else close()}
else if(e.key==='Tab'){const f=[...box.querySelectorAll('button,input,select,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];
if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}};
function close(){window.removeEventListener('keydown',kd,true);o.remove();try{if(prev&&prev.focus&&prev.isConnected)prev.focus()}catch(e){}}
window.addEventListener('keydown',kd,true);
return{o,box,close}}
function kbC(msg,opt){opt=opt||{};return new Promise(res=>{msg=String(msg==null?'':msg);
const danger=opt.danger!=null?opt.danger:/حذف|فقدان|استبدال|يُحذف|تُحذف|نهائي/.test(msg);let done=false;
const fin=v=>{if(done)return;done=true;dg.close();res(v)};
const dg=kbDlg('<div class="kbci'+(danger?' dg':'')+'" aria-hidden="true">'+(danger?'!':'؟')+'</div><div class="kbcm" id="kbcm">'+kbEsc(msg).replace(/\n/g,'<br>')+'</div><div class="kbca"><button type="button" class="btn'+(danger?' dg':'')+'" data-k="1">'+kbEsc(opt.ok||'موافق')+'</button><button type="button" class="btn o" data-k="0">'+kbEsc(opt.no||'إلغاء')+'</button></div>',{role:'alertdialog',onEsc:()=>fin(false)});
dg.box.setAttribute('aria-describedby','kbcm');
dg.box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>fin(b.dataset.k==='1'));
dg.o.addEventListener('mousedown',e=>{if(e.target===dg.o)fin(false)});
const f=dg.box.querySelector(danger?'[data-k="0"]':'[data-k="1"]');setTimeout(()=>{if(f)f.focus()},30)})}

/* ---- قفل التطبيق (رمز سري + بصمة الجهاز اختياريًا) — خاص بهذا الجهاز ---- */
const KBL={k:'kb_lock',locked:false,last:Date.now(),hid:0,fails:0,until:0,el:null};
KBL.cfg=()=>{try{const v=JSON.parse(localStorage.getItem(KBL.k)||'null');return v&&v.hash&&v.salt?v:null}catch(e){return null}};
const kbB64=u=>{u=new Uint8Array(u);let s='';u.forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const kbUn64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function kbHash(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:salt,iterations:150000,hash:'SHA-256'},k,256);return kbB64(b)}
async function kbBioAvail(){try{return !!(window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function kbBioReg(){const cr=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'مكتب كرم البربري'},
user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'kb-office',displayName:'مستخدم المكتب'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});return kbB64(cr.rawId)}
async function kbBioGet(id){await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),
allowCredentials:[{type:'public-key',id:kbUn64(id),transports:['internal']}],userVerification:'required',timeout:60000}})}
function kbLockHide(){if(!KBL.locked)return;KBL.locked=false;if(KBL.el){KBL.el.remove();KBL.el=null}
document.querySelectorAll('[data-kbi]').forEach(x=>{x.inert=false;delete x.dataset.kbi});KBL.last=Date.now()}
function kbLockShow(){const c=KBL.cfg();if(KBL.locked||!c)return;KBL.locked=true;
const el=document.createElement('div');el.id='kbLock';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','التطبيق مقفل');
el.innerHTML='<form class="kblb" autocomplete="off"><div class="kbl-mark">⚖</div><b>مكتب كرم البربري</b><p>التطبيق مقفل</p><div class="kbl-err" id="kblerr" role="alert"></div>'
+(c.cred?'<button class="btn" id="kblbio" type="button">☝ افتح ببصمة الإصبع</button><a href="#" id="kblalt">استخدام الرمز الاحتياطي</a>':'')
+'<div id="kblcode"'+(c.cred?' style="display:none"':'')+'><input id="kblpw" type="password" '+(c.num?'inputmode="numeric" ':'')+'placeholder="'+(c.num?'أدخل الرمز':'أدخل الرمز السري')+'" aria-label="الرمز السري" autocomplete="off"><button class="btn" type="submit" style="margin-top:10px">فتح</button></div>'
+'<a href="#" id="kblforgot">نسيت الرمز؟</a></form>';
document.body.appendChild(el);KBL.el=el;
[...document.body.children].forEach(x=>{if(x!==el&&x.tagName!=='SCRIPT'&&!x.inert){x.inert=true;x.dataset.kbi='1'}});
const pw=el.querySelector('#kblpw'),err=el.querySelector('#kblerr');
el.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const now=Date.now();
if(now<KBL.until){err.textContent='انتظر '+Math.ceil((KBL.until-now)/1000)+' ثانية ثم أعد المحاولة.';return}
const v=pw.value;if(!v)return;let ok=false;
try{ok=(await kbHash(v,kbUn64(c.salt)))===c.hash}catch(e){err.textContent='تعذّر التحقق على هذا المتصفح.';return}
if(ok){KBL.fails=0;kbLockHide()}else{KBL.fails++;pw.value='';
if(KBL.fails>=5){KBL.until=Date.now()+30000*Math.min(8,KBL.fails-4);err.textContent='محاولات خاطئة كثيرة. انتظر قليلًا.'}else err.textContent='الرمز غير صحيح.';pw.focus()}};
const bio=el.querySelector('#kblbio');
const tryBio=async auto=>{err.textContent='';try{await kbBioGet(c.cred);KBL.fails=0;kbLockHide()}catch(e){if(!auto)err.textContent=(e&&e.name==='NotAllowedError')?'لم تُقبل البصمة. حاول مرة أخرى أو استخدم الرمز الاحتياطي.':'تعذّر التحقق بالبصمة. استخدم الرمز الاحتياطي.'}};
if(bio){bio.onclick=()=>tryBio(false);el.querySelector('#kblalt').onclick=ev=>{ev.preventDefault();el.querySelector('#kblcode').style.display='block';try{pw.focus()}catch(e){}};if(!document.hidden)setTimeout(()=>tryBio(true),350)}
el.querySelector('#kblforgot').onclick=async ev=>{ev.preventDefault();
if(!await kbC('سيُلغى القفل ويُسجَّل خروجك من هذا الجهاز، ثم تدخل من جديد ببريدك وكلمة مرورك. هل تريد المتابعة؟',{danger:false}))return;
try{localStorage.removeItem(KBL.k)}catch(e){}kbLockHide();try{await logout()}catch(e){location.reload()}};
if(!c.cred)setTimeout(()=>{try{pw.focus()}catch(e){}},50)}
(function(){const act=()=>{KBL.last=Date.now()};
['pointerdown','keydown','touchstart','wheel','scroll'].forEach(t=>document.addEventListener(t,act,{capture:true,passive:true}));
const lim=()=>{const c=KBL.cfg();return c?Math.max(1,+c.mins||5)*60000:0};
setInterval(()=>{const L=lim();if(!L||KBL.locked)return;let busy=false;try{busy=!!(mic&&mic.on)}catch(e){}if(!busy&&Date.now()-KBL.last>L)kbLockShow()},10000);
document.addEventListener('visibilitychange',()=>{const L=lim();if(!L)return;if(document.hidden)KBL.hid=Date.now();else if(KBL.hid&&Date.now()-KBL.hid>L&&!KBL.locked)kbLockShow()});
window.addEventListener('keydown',e=>{if(!KBL.locked)return;const t=e.target,inLock=KBL.el&&KBL.el.contains(t),inDlg=t&&t.closest&&t.closest('.kbcf');
if(inDlg)return;if(!inLock){e.stopImmediatePropagation();e.preventDefault()}else if(e.key==='Escape')e.stopImmediatePropagation()},true);
if(KBL.cfg())kbLockShow()})();
const kbMinLbl=n=>n==1?'دقيقة واحدة':n==2?'دقيقتان':n<=10?n+' دقائق':n+' دقيقة';
async function kbLockForm(mode){const c=KBL.cfg(),bio=await kbBioAvail(),needCur=mode!=='new';
const title=mode==='new'?'تفعيل قفل التطبيق':mode==='chg'?'تغيير إعدادات القفل':'إيقاف القفل';
let h='<h3 class="kbh">🔒 '+title+'</h3>';
if(mode==='new')h+='<p class="kbp">القفل خاص بهذا الجهاز فقط، ولا يغيّر كلمة مرور حسابك. فعّل بصمة الإصبع للفتح اليومي، واختر رمزًا احتياطيًا (٤ خانات أو أكثر) لا تستخدمه إلا إن تعطلت البصمة.</p>';
if(needCur)h+='<label for="kbf0">الرمز الحالي</label><input type="password" id="kbf0" autocomplete="off">';
if(mode!=='off'){h+='<label for="kbf1">'+(mode==='chg'?'الرمز الجديد (اتركه فارغًا للإبقاء على الحالي)':'الرمز السري')+'</label><input type="password" id="kbf1" autocomplete="off">'
+'<label for="kbf2">تأكيد الرمز</label><input type="password" id="kbf2" autocomplete="off">'
+'<label for="kbf3">يُقفل تلقائيًا بعد عدم الاستخدام لمدة</label><select id="kbf3">'+[1,2,5,10,15,30].map(n=>'<option value="'+n+'"'+((c?c.mins:5)==n?' selected':'')+'>'+kbMinLbl(n)+'</option>').join('')+'</select>';
if(bio)h+='<label class="kbck"><input type="checkbox" id="kbf4"'+((c?!!c.cred:true)?' checked':'')+'> الفتح ببصمة الإصبع (الرمز يبقى احتياطيًا)</label>'}
h+='<div class="kbl-err" id="kbfe" role="alert"></div><div class="kbca"><button class="btn'+(mode==='off'?' dg':'')+'" id="kbfok" type="button">'+(mode==='off'?'إيقاف القفل':'حفظ')+'</button><button class="btn o" id="kbfx" type="button">إلغاء</button></div>';
const dg=kbDlg(h),q=s=>dg.box.querySelector(s),err=q('#kbfe');q('#kbfx').onclick=dg.close;
setTimeout(()=>{const f=q('#kbf0')||q('#kbf1');if(f)f.focus()},40);
q('#kbfok').onclick=async()=>{err.textContent='';
try{if(!window.crypto||!crypto.subtle){err.textContent='القفل يتطلب فتح البرنامج عبر اتصال آمن (https).';return}
if(needCur){const cur=q('#kbf0').value;if(!cur||(await kbHash(cur,kbUn64(c.salt)))!==c.hash){err.textContent='الرمز الحالي غير صحيح.';return}}
if(mode==='off'){localStorage.removeItem(KBL.k);dg.close();status('تم إيقاف القفل');return}
const p1=q('#kbf1').value,p2=q('#kbf2').value,mins=+q('#kbf3').value||5,wantBio=!!(q('#kbf4')&&q('#kbf4').checked);
const rec=Object.assign({},c||{});
if(mode==='new'||p1){if(p1.length<4){err.textContent='الرمز يجب ألا يقل عن ٤ خانات.';return}if(p1!==p2){err.textContent='تأكيد الرمز غير مطابق.';return}
const salt=crypto.getRandomValues(new Uint8Array(16));rec.salt=kbB64(salt);rec.hash=await kbHash(p1,salt);rec.num=/^\d+$/.test(p1)}
rec.mins=mins;let note='';
if(wantBio){if(!rec.cred){try{rec.cred=await kbBioReg()}catch(e){rec.cred='';note='تم تفعيل القفل بالرمز فقط (لم تُفعَّل البصمة)'}}}else rec.cred='';
localStorage.setItem(KBL.k,JSON.stringify(rec));dg.close();KBL.last=Date.now();status(note||'تم حفظ إعدادات القفل ✓')}
catch(e){err.textContent='تعذّر الحفظ على هذا المتصفح.'}}}
function kbLockMenu(){const c=KBL.cfg();if(!c){kbLockForm('new');return}
const dg=kbDlg('<h3 class="kbh">🔒 قفل التطبيق</h3><p class="kbp">القفل مفعّل على هذا الجهاز. يُقفل تلقائيًا بعد '+kbMinLbl(+c.mins||5)+' من عدم الاستخدام'+(c.cred?'، ويمكن فتحه بالبصمة':'')+'.</p>'
+'<div class="kbca col"><button type="button" class="btn" data-a="now">قفل الآن</button><button type="button" class="btn o" data-a="chg">تغيير الرمز أو المدة</button><button type="button" class="btn o" data-a="off">إيقاف القفل</button><button type="button" class="btn o" data-a="x">إغلاق</button></div>');
dg.box.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;dg.close();if(a==='now')kbLockShow();else if(a==='chg')kbLockForm('chg');else if(a==='off')kbLockForm('off')})}

/* ---- العمل دون إنترنت: نسخة محلية من آخر بيانات تم تحميلها (للعرض فقط) ---- */
const kbDB={open(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('noidb'));const r=indexedDB.open('kb_offline',1);r.onupgradeneeded=()=>{r.result.createObjectStore('c')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
async get(k){const db=await this.open();return new Promise((res,rej)=>{const q=db.transaction('c','readonly').objectStore('c').get(k);q.onsuccess=()=>{db.close();res(q.result)};q.onerror=()=>{db.close();rej(q.error)}})},
async set(k,v){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('c','readwrite');t.objectStore('c').put(v,k);t.oncomplete=()=>{db.close();res()};t.onerror=t.onabort=()=>{db.close();rej(t.error)}})},
async del(k){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('c','readwrite');t.objectStore('c').delete(k);t.oncomplete=()=>{db.close();res()};t.onerror=t.onabort=()=>{db.close();rej(t.error)}})}};
const kbCacheGet=()=>kbDB.get('data').catch(()=>null);
let kbCT=0;
function kbCacheSave(){clearTimeout(kbCT);kbCT=setTimeout(()=>{(window.requestIdleCallback||(f=>setTimeout(f,50)))(()=>{if(!loadOK||OFFLINE)return;
kbDB.set('data',{at:Date.now(),S:S}).then(()=>{try{localStorage.setItem('kb_hascache','1')}catch(e){}}).catch(e=>console.warn('تعذّر حفظ النسخة المحلية',e))},{timeout:8000})},2500)}
function kbCacheClear(){clearTimeout(kbCT);try{localStorage.removeItem('kb_hascache')}catch(e){}return kbDB.del('data').catch(()=>{})}
const kbIsNet=e=>{const m=String((e&&e.message)||e||'');return !navigator.onLine||/failed to fetch|networkerror|network request|load failed|timeout|fetch/i.test(m)};
function hasStoredSession(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
function kbOffBar(at){let b=document.getElementById('kbOff');if(!at){if(b)b.remove();return}
if(!b){b=document.createElement('div');b.id='kbOff';b.setAttribute('role','status');const mw=document.getElementById('mw'),mn=document.getElementById('main');if(!mw||!mn)return;mw.insertBefore(b,mn)}
b.innerHTML='<span>📴 نسخة محفوظة — للعرض فقط. آخر تحديث للبيانات: <b>'+kbEsc(new Date(at).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'}))+'</b></span><button type="button" class="btn s" onclick="kbReconnect()">إعادة الاتصال</button>'}
function startOffline(rec,why){offS=JSON.stringify(rec.S);S=idClean(rec.S);OFFLINE=true;loadOK=false;loadFail='';snap={};for(const k in TB)snap[k]={};snapUA={};
cfgLoad();sTab=CFG.ses.defTab||'tom';ready=true;startBusy=false;kbHashAlerts();status(why?'تعذّر الاتصال — تُعرض آخر نسخة محمّلة (للعرض فقط)':'');
render();kbOffBar(rec.at);window.kbSplash&&kbSplash.hide()}
function offBlocked(){status('📴 لم يتم الاتصال بعد — البرنامج للعرض فقط ولم يُحفظ أي تعديل. انتظر التحديث أو اضغط «إعادة الاتصال».',1);
if(offRev)return;offRev=setTimeout(()=>{offRev=0;try{S=idClean(JSON.parse(offS))}catch(e){}render()},60)}
/* الاتصال في الخلفية: تظل الشاشة المحفوظة ظاهرة (للعرض فقط) حتى تكتمل البيانات الجديدة */
async function kbReconnect(){if(startBusy||!OFFLINE)return;
if(!navigator.onLine){status('ما زال الاتصال غير متاح',1);return}
if(!sb){location.reload();return}
startBusy=true;status('جارٍ تحديث البيانات…');
try{const r=await Promise.race([(async()=>{const x=await sb.auth.getSession();if(!(x.data&&x.data.session))return null;await probeUA();return fetchAll()})(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),30000))]);
if(!OFFLINE)return;
if(!r){if(hasStoredSession()){status('ما زال الاتصال غير متاح',1);return}OFFLINE=false;kbOffBar(0);ready=false;status('');loginUI();return}
clearTimeout(offRev);offRev=0;applyAll(r);OFFLINE=false;kbOffBar(0);cfgLoad();status('');
if(!document.querySelector('.modal')){const a=document.activeElement;render(!!(a&&a.classList.contains('srch')))}
kbPushRefresh(true);kbCacheSave();kbFontsLater();
if(legacyImg){legacyImg=false;cfgSave(CFG).catch(e=>console.warn('تعذّر نقل الشعار إلى التخزين',e))}
schedBackup()}
catch(e){status('تعذّر الاتصال — تُعرض آخر نسخة محمّلة (للعرض فقط)',1)}
finally{startBusy=false}}
window.addEventListener('online',()=>{if(OFFLINE)kbReconnect()});

if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}

const uid=()=>Math.random().toString(36).slice(2,9);
const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'<span class="m">'+Number(n||0).toLocaleString('ar-EG')+' ج.م</span>';
const DEGS=['أول درجة','استئناف','نقض','تنفيذ','إشكال في التنفيذ','أخرى'];
const TYPES=['مدني','جنائي','جنح','أسرة وأحوال شخصية','تجاري','عمالي','إداري','مجلس الدولة','تعويضات','ميراث','أخرى'];
const ST=['متداولة','مؤجلة','محجوزة للحكم','عرض','منتهية'];
const KB_CONFIG={url:'https://pmzxapylkfpmjvyiemds.supabase.co',key:'sb_publishable_gJ17lwRuPXzFMf0A3olNFA_QzRp9PTL'};
let S={clients:[],cases:[],sessions:[],tasks:[],pays:[],exps:[],msgs:[]},sb=null,snap={},busy=Promise.resolve(),ready=false;
const TB={clients:'clients',cases:'cases',sessions:'sessions',tasks:'tasks',pays:'payments',exps:'expenses',msgs:'messages_log'};
const rid=x=>x.id||x.sid+':'+x.type;
/* ===== الإعدادات المركزية (تُحفظ في القاعدة داخل سجل خاص بجدول messages_log، فلا حاجة لتعديل Supabase) ===== */
const TYPES_DEF=[...TYPES];
const CLAUSES_DEF=[
  'الأتعاب المتفق عليها هي أتعاب محاماة فقط، ولا تشمل الرسوم القضائية ولا مصاريف الإعلان ولا أتعاب الخبراء ولا أي مصروفات أخرى.',
  'يتحمل الطرف الأول المصاريف والرسوم اللازمة لإنجاز العمل ويسددها عند طلبها، وتُقيَّد في حساب مستقل ولا تُعدّ من الأتعاب.',
  'يلتزم الطرف الثاني ببذل العناية اللازمة في مباشرة العمل المتفق عليه، ولا يضمن نتيجته.',
  'يلتزم الطرف الأول بموافاة الطرف الثاني بالمستندات والمعلومات اللازمة وبحضور ما يُطلب منه من إجراءات.',
  'لا يُعتد بأي تعديل على هذا الاتفاق إلا إذا كان مكتوبًا وموقعًا من الطرفين.',
  'تُحال أي منازعة ناشئة عن هذا الاتفاق إلى الجهة القضائية المختصة وفقًا للقانون.',
  'حُرر هذا الاتفاق من نسختين، بيد كل طرف نسخة للعمل بموجبها.'
].join('\n');
const WA_DEF={
  remind:'السيد/ة {client}،\nتحية طيبة من {office}.\nنذكّركم بموعد جلسة {day} {date} في القضية {ref} أمام {where}.[[\nالمطلوب في الجلسة: {req}]]\nنرجو التواجد في الموعد المحدد.',
  postpone:'السيد/ة {client}،\nتحية طيبة من {office}.\nنفيدكم بأنه تم تأجيل جلسة {olddate} في القضية {ref} أمام {where}.\nموعد الجلسة الجديدة: {newdate}.\nنرجو التواجد في الموعد المحدد.',
  postponeNo:'السيد/ة {client}،\nتحية طيبة من {office}.\nنفيدكم بأنه تم تأجيل جلسة {olddate} في القضية {ref} أمام {where}.\nسنوافيكم بموعد الجلسة الجديدة فور تحديده.',
  decision:'السيد/ة {client}،\nتحية طيبة من {office}.\nنفيدكم بأنه تم حضور جلسة {date} في القضية {ref}.\nقرار المحكمة: {decision}[[ – {details}]].[[\nموعد الجلسة الجديدة: {newdate}.]][[\nالمطلوب قبل الجلسة القادمة: {todo}]]'
};
const CFG_DEF={
  office:{name:'مكتب الأستاذ كرم البربري للمحاماة والاستشارات القانونية',full:'مكتب الأستاذ كرم سامي البربري للمحاماة والاستشارات القانونية',role:'المحامي بالاستئناف العالي ومجلس الدولة — ماجستير القانون العام والعلوم الإدارية',addr:'أمام بوابة استاد المحلة الكبرى، أعلى فتح الله، عمارة 12، الدور الثاني',tel:'01066198215 — 01204403459',email:'',city:'المحلة الكبرى',logo:'',head:'',logoPath:'',headPath:''},
  print:{size:'A4',mar:14,fs:12,fw:400,lh:1.55,tfont:'katibeh',tall:false,hdr:true,hs:0,ftr:true,fsp:0,clauses:CLAUSES_DEF},
  wa:Object.assign({cc:'20'},WA_DEF),
  ses:{lawyer:'كرم البربري',ctype:'مدني',cstatus:'متداولة',types:TYPES_DEF.join('\n'),weekDays:6,defTab:'tom',autoPend:true,tpri:'متوسطة',tstat:'جديدة',dueDays:3},
  rem:{hour:19},
  dl:{hol:''}
};
const clone=o=>JSON.parse(JSON.stringify(o));
const dmerge=(a,b)=>{for(const k in b){if(b[k]&&typeof b[k]=='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]=='object')dmerge(a[k],b[k]);else a[k]=b[k]}return a};
const clampN=(v,a,b,df)=>{v=+v;return isFinite(v)?Math.min(b,Math.max(a,v)):df};
let CFG=clone(CFG_DEF),CD=null,CDdirty=false;
window.kbCfg=()=>CFG;
const cfgRec=()=>S.msgs.find(x=>x.id==='__cfg__');
const hasFont=()=>{try{return !!localStorage.getItem('kb_tfont')}catch(e){return false}};
const tfStack=k=>({katibeh:"'Katibeh','Aref Ruqaa','Amiri',serif",ruqaa:"'Aref Ruqaa','Amiri',serif",amiri:"'Amiri','Aref Ruqaa',serif",cairo:"'Cairo','IBM Plex Sans Arabic',sans-serif",custom:(hasFont()?"'KBThuluth',":'')+"'Katibeh','Aref Ruqaa','Amiri',serif"}[k]||"'Katibeh','Aref Ruqaa','Amiri',serif");
const TL=()=>[...new Set([...TYPES,...S.cases.map(k=>k.type).filter(Boolean)])];
function cfgStyle(){let st=document.getElementById('kbCfgCss');if(!st){st=document.createElement('style');st.id='kbCfgCss';document.body.appendChild(st)}
const p=CFG.print,sz=['A4','A5','Letter'].includes(p.size)?p.size:'A4';
st.textContent=`:root{--kbtf:${tfStack(p.tfont)};--kbfw:${+p.fw===700?700:400};--kbfs:${clampN(p.fs,9,20,12)}pt;--kblh:${clampN(p.lh,1.2,2.4,1.55)}}@page{size:${sz};margin:${clampN(p.mar,5,30,14)}mm}@media print{#tplPrint .kbdoc{font-size:${clampN(p.fs,9,20,12)}pt!important;line-height:${clampN(p.lh,1.2,2.4,1.55)}!important}}`}
function cfgFont(){let st=document.getElementById('kbFontCss');if(!st){st=document.createElement('style');st.id='kbFontCss';document.head.appendChild(st)}
let u='';try{u=localStorage.getItem('kb_tfont')||''}catch(e){}
st.textContent=u?`@font-face{font-family:'KBThuluth';src:url("${u}");font-display:swap}`:'';
if(u&&document.fonts&&document.fonts.load){try{document.fonts.load('400 24px KBThuluth','عقد')}catch(e){}}}
function cfgApply(){const L=String(CFG.ses.types||'').split('\n').map(x=>x.trim()).filter(Boolean);TYPES.length=0;(L.length?L:TYPES_DEF).forEach(x=>TYPES.push(x));if(!TYPES.includes('جنح'))TYPES.push('جنح');cfgStyle();cfgFont()}
/* الشعار وصورة الترويسة: تُخزَّن في Supabase Storage (المسار فقط داخل __cfg__)، وتُحمَّل إلى الذاكرة كـ data URL للطباعة */
const IMGK=['logo','head'],IMGC={};let legacyImg=false;
const cfgForDb=c=>{const x=clone(c);x.office.logo='';x.office.head='';delete x.office.logoClr;delete x.office.headClr;return x};
function d2b(u){const p=u.split(','),mime=(p[0].match(/:(.*?);/)||[])[1]||'image/png',bin=atob(p[1]),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime})}
async function cfgImgSync(c){const o=c.office,orph=[];
for(const k of IMGK){const pk=k+'Path',v=o[k]||'';
if(v.startsWith('data:')&&v!==IMGC[o[pk]]){const jp=v.startsWith('data:image/jpeg'),path='_cfg/'+k+'-'+uid()+(jp?'.jpg':'.png');
const {error}=await sb.storage.from(BK).upload(path,d2b(v),{contentType:jp?'image/jpeg':'image/png'});if(error)throw error;
if(o[pk])orph.push(o[pk]);o[pk]=path;IMGC[path]=v}
else if(!v&&o[k+'Clr']&&o[pk]){orph.push(o[pk]);o[pk]=''}
delete o[k+'Clr']}
return orph}
async function cfgImgLoad(){let ch=false;
for(const k of IMGK){const p=CFG.office[k+'Path'];if(!p||CFG.office[k])continue;
try{let u=IMGC[p];if(!u){const {data,error}=await sb.storage.from(BK).download(p);if(error)throw error;
u=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(data)});IMGC[p]=u}
if(CFG.office[k+'Path']===p){CFG.office[k]=u;ch=true;if(CD&&!CD.office[k]&&!CD.office[k+'Clr'])CD.office[k]=u}}
catch(e){console.warn('تعذّر تحميل صورة الترويسة/الشعار',p,e)}}
if(ch&&page==='settings')render()}
function cfgLoad(){let st=null;const r=cfgRec();
if(r&&r.cfg)st=r.cfg;else{try{st=JSON.parse(localStorage.getItem('kb_cfg')||'null')}catch(e){}}
CFG=dmerge(clone(CFG_DEF),st||{});
if(!st){try{const h=localStorage.getItem('kb_rh');if(h!==null)CFG.rem.hour=clampN(h,0,23,19)}catch(e){}}
const o=CFG.office;IMGK.forEach(k=>{const v=o[k]||'';if(v.startsWith('data:'))legacyImg=true;else{const p=o[k+'Path'];o[k]=(p&&IMGC[p])||''}});
cfgApply();if(sb)cfgImgLoad()}
async function cfgSave(c){c=dmerge(clone(CFG_DEF),clone(c));const p=c.print,s=c.ses;
p.mar=clampN(p.mar,5,30,14);p.fs=clampN(p.fs,9,20,12);p.fw=+p.fw===700?700:400;p.lh=clampN(p.lh,1.2,2.4,1.55);p.hs=clampN(p.hs,0,60,0);p.fsp=clampN(p.fsp,0,60,0);
s.weekDays=Math.round(clampN(s.weekDays,1,30,6));s.dueDays=Math.round(clampN(s.dueDays,0,60,3));c.rem.hour=Math.round(clampN(c.rem.hour,0,23,19));
if(!String(c.office.name||'').trim())c.office.name=CFG_DEF.office.name;
const orph=await cfgImgSync(c);
CFG=c;let r=cfgRec();if(!r){r={id:'__cfg__'};S.msgs.push(r)}r.cfg=cfgForDb(CFG);
try{localStorage.setItem('kb_cfg',JSON.stringify(cfgForDb(CFG)));localStorage.setItem('kb_rh',CFG.rem.hour)}catch(e){}
cfgApply();save();
if(orph.length)busy=busy.then(()=>{if(!fail)return sb.storage.from(BK).remove(orph)}).catch(()=>{});
if(window.kbTplReset)window.kbTplReset()}
cfgApply();
/* قوالب واتساب: [[ ... ]] يُحذف السطر كله إذا كان أحد متغيراته فارغًا */
function tpl(t,v){return String(t||'').replace(/\[\[([\s\S]*?)\]\]/g,(a,x)=>{let ok=true;x.replace(/\{(\w+)\}/g,(m0,k)=>{if(!v[k])ok=false;return ''});return ok?x:''}).replace(/\{(\w+)\}/g,(a,k)=>(k in v)?v[k]:a)}

/* ===== المهام المستحقة ===== */
const openT=()=>S.tasks.filter(t=>t.status!='منجزة');
const todayT=()=>openT().filter(t=>t.due==today);
const dueT=()=>openT().filter(t=>t.due<=today);
const soonT=()=>openT().filter(t=>t.due>today&&t.due<=d(+CFG.ses.dueDays||0));
const dayDiff=x=>Math.round((new Date(x+'T00:00')-new Date(today+'T00:00'))/864e5);
const dueBadge=t=>t.due<today?'<span class="badge x">متأخرة '+(-dayDiff(t.due))+' يوم</span>':t.due==today?'<span class="badge w">اليوم</span>':'<span class="badge">بعد '+dayDiff(t.due)+' يوم</span>';
function dueCard(){const a=[...dueT(),...soonT()].sort((x,y)=>x.due>y.due?1:x.due<y.due?-1:0);
return `<div class="card al"><h3>✔ المهام المستحقة <span class="cnt">${a.length}</span></h3>${tbl(['المهمة','العميل','الاستحقاق',''],a.slice(0,8).map(t=>`<tr class="k" onclick="go('tasks','due')"><td>${isAdm(t)?`<b>${admNo(t)}</b> `:''}${esc(t.title)}<br>${catTag(t)}</td><td>${esc(cl(t.client))}</td><td>${esc(t.due)}<br>${dueBadge(t)}</td><td onclick="event.stopPropagation()"><div class="act"><button class="btn s" onclick="doneT('${t.id}')">إنجاز</button><button class="btn o s" onclick="openForm('tasks',S.tasks.find(x=>x.id=='${t.id}'))">تعديل</button><button class="btn o s" onclick="postponeT('${t.id}')">تأجيل</button></div></td></tr>`))}${a.length>8?`<p style="margin:8px 0 0"><a href="#" onclick="go('tasks','due');return false">عرض كل المهام المستحقة (${a.length}) ›</a></p>`:''}<p style="color:var(--mu);font-size:12.5px;margin:8px 0 0">تشمل المتأخرة ومهام اليوم والمهام المستحقة خلال ${+CFG.ses.dueDays||0} أيام قادمة (تُضبط من الإعدادات).</p></div>`}

/* ===== تصنيف المهام: مكتبية / إدارية (الحقول الإضافية cat/type/seq/hist تُحفظ داخل عمود data الموجود، دون تعديل القاعدة) ===== */
const TTYPES={'مكتبية':['إعداد صحيفة دعوى','إعداد استئناف','إعداد مذكرة','طعن بالنقض','صياغة عقد','إعداد إنذار','مراجعة ملف','أخرى'],'إدارية':['استخراج صورة رسمية من حكم','تنفيذ تصريح','استخراج شهادة من الجدول','استخراج محضر','إعلان','سحب ملف','سداد رسوم','أخرى']};
const isAdm=t=>t.cat=='إدارية';
const tcat=t=>isAdm(t)?'إدارية':'مكتبية';
const admAll=()=>S.tasks.filter(isAdm);
const admOpen=()=>admAll().filter(t=>t.status!='منجزة');
const admTom=()=>admOpen().filter(t=>t.due==d(1));
const catTag=t=>`<span class="badge ${isAdm(t)?'w':''}">${isAdm(t)?'إدارية':'مكتبية'}</span>`;
const admNo=t=>t.seq?'إ-'+String(t.seq).padStart(3,'0'):'—';
const nextSeq=()=>admAll().reduce((a,t)=>Math.max(a,+t.seq||0),0)+1;
const admInfo=t=>{const k=S.cases.find(x=>x.id==t.caseId)||{};return{k,cl:cl(k.client||t.client),opp:k.opp||'',no:k.no?k.no+'/'+k.year:'',court:[k.court,k.circuit].filter(Boolean).join(' – ')}};
const addDays=(s,n)=>{const x=new Date(s+'T00:00');x.setDate(x.getDate()+n);return ymd(x)};
let tcf='';
const newTask=c=>({id:uid(),cat:c,due:today,pri:CFG.ses.tpri,status:CFG.ses.tstat});
function taskForm(rec,after){
const isNew=!rec||!S.tasks.some(x=>x.id==rec.id);rec=rec||newTask('مكتبية');
const o=(a,v)=>a.map(x=>`<option ${v==x?'selected':''}>${esc(x)}</option>`).join('');
const copt=S.cases.map(k=>`<option value="${esc(k.id)}" ${rec.caseId==k.id?'selected':''}>${esc(cs(k.id))}</option>`).join('');
const clopt=clSorted().map(c=>`<option value="${esc(c.id)}" ${rec.client==c.id?'selected':''}>${esc(c.name)}</option>`).join('');
const m=modal(`<h3>${isNew?'إضافة':'تعديل'} مهمة</h3><form id="ff" class="ffg">
<div class="fld w2"><label>تصنيف المهمة *</label><div class="bar"><label class="kbt-chk"><input type="radio" name="cat" value="مكتبية" ${!isAdm(rec)?'checked':''}> 🖋 مكتبية (إعداد وصياغة)</label><label class="kbt-chk"><input type="radio" name="cat" value="إدارية" ${isAdm(rec)?'checked':''}> 🚶 إدارية (استخراجات وتحركات خارج المكتب)</label></div></div>
<div class="fld w2"><label>نوع المهمة</label><select name="type" id="tfT"></select></div>
<div class="fld w2"><label>عنوان المهمة *</label><input name="title" required value="${esc(rec.title)}"></div>
<div class="fld w2"><label id="tfCl">القضية</label><input type="search" id="tfCs" autocomplete="off" placeholder="🔍 بحث فوري: رقم القضية أو السنة أو الموكل أو الخصم أو النوع…" style="margin-bottom:6px"><select name="caseId" id="tfC"><option value="">—</option>${copt}</select><div class="bar" style="margin-top:4px"><small id="tfCn" style="color:var(--mu)"></small><button type="button" class="btn o s" id="tfLast" style="display:none"></button></div></div>
<div class="fld w2" id="tfInfo" style="display:none"></div>
<div class="fld w2" id="tfClW"><label>العميل</label><select name="client"><option value="">—</option>${clopt}</select></div>
<div class="fld"><label>تاريخ الاستحقاق *</label><input name="due" type="date" required value="${esc(rec.due)}"></div>
<div class="fld"><label>الأولوية</label><select name="pri">${o(['عالية','متوسطة','منخفضة'],rec.pri)}</select></div>
<div class="fld"><label>الحالة</label><select name="status">${o(['جديدة','قيد التنفيذ','منجزة'],rec.status)}</select></div>
<div class="fld w2" id="tfRem" style="display:none"><div class="note" style="margin:0">🔔 المهمة الإدارية يظهر لها تذكير قبل موعدها بيوم في لوحة التحكم والتنبيهات، ويتبع أي تعديل في التاريخ تلقائيًا. للتأجيل السريع استخدم زر «تأجيل» في قائمة المهام.</div></div>
<div class="fld w2"><label>ملاحظات</label><textarea name="notes" rows="2">${esc(rec.notes)}</textarea></div>
<div class="bar fbar"><button class="btn">حفظ</button><button type="button" class="btn o" id="cx">إلغاء</button></div></form>`);
const g=s=>m.querySelector(s),F=g('#ff'),cat=()=>F.elements.cat.value;let lastAuto='';
const info=()=>{const k=S.cases.find(x=>x.id==F.elements.caseId.value),b=g('#tfInfo');if(!k){b.style.display='none';return}
const c=S.clients.find(x=>x.id==k.client)||{};b.style.display='';
b.innerHTML=`<div class="sum" style="font-weight:500;margin:0"><b>الموكل:</b> ${esc(c.name)||'—'} · <b>الخصم:</b> ${esc(k.opp)||'—'}<br><b>رقم القضية:</b> ${esc(k.no)}/${esc(k.year)} · <b>المحكمة:</b> ${esc(k.court)||'—'} · <b>الدائرة:</b> ${esc(k.circuit)||'—'}</div>`;
if(!F.elements.client.value)F.elements.client.value=k.client||''};
const fillTitle=()=>{const t=F.elements.title,v=g('#tfT').value;if(!t.value||t.value==lastAuto){t.value=v=='أخرى'?'':v;lastAuto=t.value}};
const upd=(keep)=>{const adm=cat()=='إدارية',tp=g('#tfT'),cur=keep?(rec.type||''):tp.value;
tp.innerHTML=TTYPES[cat()].map(x=>`<option ${x==cur?'selected':''}>${esc(x)}</option>`).join('');
g('#tfCl').textContent=adm?'القضية * (تُملأ بياناتها تلقائيًا عند الاختيار)':'القضية (اختياري)';g('#tfClW').style.display=adm?'none':'';g('#tfRem').style.display=adm?'':'none';F.elements.caseId.required=adm;info()};
upd(true);
F.querySelectorAll('input[name=cat]').forEach(r=>r.onchange=()=>{upd(false);fillTitle()});
g('#tfT').onchange=fillTitle;
const LCK='kb_lastcase',selC=g('#tfC'),srcC=g('#tfCs'),cnt=g('#tfCn'),lastB=g('#tfLast');
const caseHay=k=>nz([k.no+'/'+k.year,k.no,k.year,k.type,k.opp,k.subject,k.court,k.circuit,cl(k.client)].join(' '));
const filt=()=>{const ts=nz(srcC.value).split(/\s+/).filter(Boolean),cur=selC.value;
const a=S.cases.filter(k=>k.id==cur||!ts.length||ts.every(t=>caseHay(k).includes(t)));
selC.innerHTML='<option value="">—</option>'+a.map(k=>`<option value="${esc(k.id)}" ${cur==k.id?'selected':''}>${esc(cs(k.id))} · ${esc(cl(k.client))}</option>`).join('');
selC.value=cur;cnt.textContent=ts.length?(a.filter(k=>k.id!=cur).length+' نتيجة'):'';
if(ts.length&&a.length==2&&!cur){const f=a.find(k=>k.id!=cur);if(f){selC.value=f.id;info()}}};
srcC.oninput=filt;
srcC.onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();const f=[...selC.options].find(o=>o.value&&o.value!=selC.value)||[...selC.options].find(o=>o.value);if(f){selC.value=f.value;info()}}};
let lastId='';try{lastId=localStorage.getItem(LCK)||''}catch(e){}
const lk=S.cases.find(k=>k.id==lastId);
if(lk&&!rec.caseId){lastB.style.display='';lastB.textContent='↺ آخر قضية: '+cs(lk.id);lastB.onclick=()=>{srcC.value='';filt();selC.value=lk.id;info()}}
selC.onchange=info;
g('#cx').onclick=()=>m.remove();
F.onsubmit=ev=>{ev.preventDefault();const fd=new FormData(F),c=fd.get('cat'),od=rec.due;
if(c=='إدارية'&&!fd.get('caseId')){alert('المهمة الإدارية يجب ربطها بقضية مسجلة.');return}
['title','type','caseId','client','due','pri','status','notes'].forEach(k=>rec[k]=fd.get(k)||'');
rec.cat=c;const k=S.cases.find(x=>x.id==rec.caseId);if(k)rec.client=k.client||rec.client;
if(c=='إدارية'&&!rec.seq)rec.seq=nextSeq();
if(!isNew&&od&&od!=rec.due)(rec.hist=rec.hist||[]).push({at:today,from:od,to:rec.due});
if(rec.caseId){try{localStorage.setItem(LCK,rec.caseId)}catch(e){}}
const i=S.tasks.findIndex(x=>x.id==rec.id);i<0?S.tasks.push(rec):S.tasks[i]=rec;save();m.remove();render();after&&after();taskAsk(rec,isNew?(rec.status=='منجزة'?null:'new'):(od&&od!=rec.due?'post':null))}}
function caseTask(cid,cat){const k=S.cases.find(x=>x.id==cid);if(!k)return;const r=newTask(cat||'مكتبية');r.caseId=cid;r.client=k.client;taskForm(r)}
/* ===== أقسام قابلة للطي في صفحة القضية (العنوان فقط افتراضيًا) ===== */
const COL=new Set((()=>{try{const v=JSON.parse(localStorage.getItem('kb_col'));if(Array.isArray(v))return v}catch(e){}return ['d-ses','d-qa','d-s1','d-s2','d-s3','d-s4']})());
function colCard(key,html){
  html=String(html||'').trim();if(!html)return '';
  const pm=html.match(/^<div class="card((?: [\w-]+)*)">/),e=html.indexOf('</h3>');
  if(!pm||e<0)return html;
  const pre=pm[0],head=html.slice(pre.length,e+5),body=html.slice(e+5,html.lastIndexOf('</div>')),open=COL.has(key);
  return '<div class="card'+pm[1]+' cc'+(open?' open':'')+'" data-cc="'+key+'"><div class="cch" role="button" tabindex="0" aria-expanded="'+open+'" title="اضغط لإظهار التفاصيل أو إخفائها">'+head+'<span class="ccar" aria-hidden="true">‹</span></div><div class="ccb"><div class="ccin">'+body+'</div></div></div>'
}
function colToggle(h){
  const c=h.closest('.cc');if(!c)return;
  const o=!c.classList.contains('open');c.classList.toggle('open',o);h.setAttribute('aria-expanded',o);
  o?COL.add(c.dataset.cc):COL.delete(c.dataset.cc);
  try{localStorage.setItem('kb_col',JSON.stringify([...COL]))}catch(e){}
}
document.addEventListener('click',e=>{
  const h=e.target.closest&&e.target.closest('.cc>.cch');if(!h)return;
  if(e.target.closest('button,a,input,select,textarea,label'))return;
  colToggle(h)
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const h=e.target.classList&&e.target.classList.contains('cch')?e.target:null;if(!h)return;
  e.preventDefault();colToggle(h)
});
function taskLogCard(k){const a=S.tasks.filter(t=>t.caseId==k.id).sort((x,y)=>(x.status=='منجزة')-(y.status=='منجزة')||(x.due>y.due?1:x.due<y.due?-1:0)),op=a.filter(t=>t.status!='منجزة').length;
return `<div class="card"><h3>✔ سجل المهمات <span class="cnt">${op}</span> <span class="bar" style="display:inline-flex;margin-inline-start:8px"><button class="btn s" onclick="caseTask('${k.id}','مكتبية')">+ مكتبية</button><button class="btn gd s" onclick="caseTask('${k.id}','إدارية')">+ إدارية</button></span></h3>${tbl(['المهمة','النوع','الاستحقاق','الحالة',''],a.map(t=>`<tr><td>${isAdm(t)?`<b>${admNo(t)}</b> `:''}${esc(t.title)}${t.notes?`<br><small style="color:var(--mu)">${esc(t.notes)}</small>`:''}</td><td>${catTag(t)}${t.type?`<br><small>${esc(t.type)}</small>`:''}</td><td>${esc(t.due)}${t.status!='منجزة'?'<br>'+dueBadge(t):''}${(t.hist||[]).length?`<br><small style="color:var(--mu)">أُجّلت ${t.hist.length} مرة</small>`:''}</td><td>${badge(t.status)}</td><td><div class="act">${t.status!='منجزة'?`<button class="btn s" onclick="doneT('${t.id}')">${isAdm(t)?'تم التنفيذ':'إنجاز'}</button><button class="btn o s" onclick="postponeT('${t.id}')">تأجيل</button>`:''}${taskBtn(t)}<button class="btn o s" onclick="openForm('tasks',S.tasks.find(x=>x.id=='${t.id}'))">تعديل</button></div></td></tr>`))}</div>`}
function postponeT(id){const t=S.tasks.find(x=>x.id==id);if(!t)return;const base=t.due<today?today:t.due;
const m=modal(`<h3>تأجيل / تعديل موعد المهمة</h3><p><b>${esc(t.title)}</b><br>الموعد الحالي: ${esc(t.due)}</p><div class="ffg"><div class="fld"><label>الموعد الجديد *</label><input type="date" id="pt1" value="${addDays(base,1)}"></div><div class="fld"><label>سبب التأجيل (اختياري)</label><input id="pt2"></div></div><div class="bar" style="margin:8px 0">${[1,2,3,7].map(n=>`<button type="button" class="btn o s" data-n="${n}">+${n} يوم</button>`).join('')}</div><p style="color:var(--mu);font-size:13px">يتحدّث التنبيه المرتبط بالمهمة تلقائيًا بحسب الموعد الجديد.</p><div class="bar fbar"><button class="btn" id="ptok">حفظ الموعد الجديد</button><button class="btn o" id="ptx">إلغاء</button></div>`);
const g=s=>m.querySelector(s);g('#ptx').onclick=()=>m.remove();
m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{g('#pt1').value=addDays(base,+b.dataset.n)});
g('#ptok').onclick=()=>{const nd=g('#pt1').value,why=g('#pt2').value.trim();if(!nd){alert('اختر الموعد الجديد.');return}if(nd==t.due){m.remove();return}
(t.hist=t.hist||[]).push({at:today,from:t.due,to:nd,why});const k=S.cases.find(x=>x.id==t.caseId);
if(k&&isAdm(t)){k.timeline=k.timeline||[];k.timeline.push({t:today,x:'تأجيل عمل إداري «'+t.title+'» من '+t.due+' إلى '+nd+(why?' – '+why:'')})}
t.due=nd;save();m.remove();render();taskAsk(t,'post')}}
function admAlertCard(force){const a=admTom();if(!a.length)return '';
if(!force&&!alertsOn())return `<div class="note">لديك ${a.length} عمل إداري مستحق غدًا. يظهر تنبيه التذكير الساعة ${hourLabel()}، أو افتح <a href="#" onclick="go('alerts');return false">صفحة التنبيهات</a> الآن.</div>`;
return `<div class="card al"><h3>🚶 تنبيه: أعمال إدارية مستحقة غدًا (${a.length})</h3>${tbl(['م','الإجراء','القضية / الموكل','الاستحقاق',''],a.sort((x,y)=>(+x.seq||0)-(+y.seq||0)).map(t=>{const i=admInfo(t);return `<tr${S.cases.some(c=>c.id==t.caseId)?` class="k" onclick="go('case:${t.caseId}')"`:''}><td>${admNo(t)}</td><td>${esc(t.title)}</td><td>${esc(cs(t.caseId))}<br>${esc(i.cl)}</td><td>${esc(t.due)}</td><td onclick="event.stopPropagation()"><div class="act"><button class="btn s" onclick="doneT('${t.id}')">تم التنفيذ</button><button class="btn o s" onclick="postponeT('${t.id}')">تأجيل</button></div></td></tr>`}))}</div>`}
function tickAdm(){if(!ready||!alertsOn())return;const a=admTom();if(!a.length)return;
const sg=a.map(x=>x.id+x.due).sort().join('|');let h=0;for(let i=0;i<sg.length;i++)h=(h*31+sg.charCodeAt(i))|0;
const key='kb_ad_'+today+'_'+h;let seen=null;try{seen=localStorage.getItem(key)}catch(e){}if(seen)return;try{localStorage.setItem(key,'1')}catch(e){}
if(!kbPushOn&&typeof Notification!='undefined'&&Notification.permission=='granted')try{new Notification('تذكير بأعمال إدارية غدًا',{body:'لديك '+a.length+' عمل إداري مستحق غدًا. افتح التطبيق للتفاصيل.'})}catch(e){}
if(page=='dash'||page=='alerts')render();else nav()}
/* ===== إيصالات القبض المتسلسلة (rno/rseq/ryr/rdate تُحفظ داخل data الدفعة) ===== */
function nextRno(){const y=+today.slice(0,4),mx=S.pays.reduce((a,p)=>p.ryr==y&&+p.rseq>a?+p.rseq:a,0);return{ryr:y,rseq:mx+1,rno:y+'/'+String(mx+1).padStart(4,'0'),rdate:today}}
function stampRno(p){if(p.rno)return false;Object.assign(p,nextRno());return true}
function offerReceipt(id){setTimeout(async()=>{await busy;const p=S.pays.find(x=>x.id==id);if(p&&await kbC('تم تسجيل الدفعة بإيصال رقم '+p.rno+'. هل تريد طباعة الإيصال الآن؟'))receipt(id)},80)}

/* ===== صفحة الإعدادات ===== */
let setTab='office';
const SETSEC=[['office','🏛 بيانات المكتب'],['print','🖨 الطباعة والنماذج'],['wa','💬 التنبيهات وواتساب'],['ses','⚖ الجلسات والمهام'],['data','💾 النسخ الاحتياطي']];
const sgp=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const ssp=(o,p,v)=>{const a=p.split('.'),l=a.pop();a.reduce((x,k)=>x[k],o)[l]=v};
function sf(p,l,ty,o){o=o||{};const v=sgp(CD,p),w=(o.w||ty=='area')?' w2':'';
if(ty=='chk')return `<div class="fld w2"><label class="tg"><input type="checkbox" data-p="${p}" ${v?'checked':''}> ${l}</label>${o.h?`<small>${o.h}</small>`:''}</div>`;
let h=`<div class="fld${w}"><label>${l}</label>`;
if(ty=='area')h+=`<textarea data-p="${p}" rows="${o.rows||3}">${esc(v)}</textarea>`;
else if(ty=='sel')h+=`<select data-p="${p}">${o.o.map(([a,b])=>`<option value="${esc(a)}" ${String(v)==String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
else if(ty=='num')h+=`<input type="number" data-p="${p}" value="${esc(v)}" min="${o.min}" max="${o.max}" step="${o.step||1}">`;
else h+=`<input data-p="${p}" value="${esc(v)}">`;
return h+(o.h?`<small>${o.h}</small>`:'')+'</div>'}
function simg(p,l,hint){const v=sgp(CD,p);return `<div class="fld w2"><label>${l}</label><div class="bar">${v?`<img src="${esc(v)}" alt="" style="max-height:64px;max-width:240px;border:1px solid var(--bd);border-radius:6px;background:#fff">`:'<span style="color:var(--mu)">لا توجد صورة</span>'}<input type="file" accept="image/*" data-img="${p}" style="max-width:260px">${v?`<button type="button" class="btn r s" onclick="setImgClear('${p}')">إزالة</button>`:''}</div><small>${hint}</small></div>`}
function setImgClear(p){ssp(CD,p,'');ssp(CD,p+'Clr',1);cfgDirty(1);render()}
function readImg(file,maxW,type){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const sc=Math.min(1,maxW/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));const x=c.getContext('2d');if(type=='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0,c.width,c.height);res(c.toDataURL(type,.88))};im.src=fr.result};fr.readAsDataURL(file)})}
const fontBox=()=>`<div class="fld w2"><label>رفع خط ثلث حقيقي (TTF / OTF / WOFF2) — اختياري</label><div class="bar"><input type="file" accept=".ttf,.otf,.woff,.woff2" id="fontUp" style="max-width:280px"><span style="font-size:13px;color:var(--mu)">${hasFont()?'✓ يوجد خط مرفوع على هذا الجهاز':'لا يوجد خط مرفوع'}</span>${hasFont()?'<button type="button" class="btn r s" onclick="fontClear()">إزالة الخط</button>':''}</div><small>لا يوجد خط ثلث مجاني كامل على Google Fonts، لذا الافتراضي «كاتبيه» (نسخ بلمسات ثلث) مع بدائل. إن امتلكت ملف خط ثلث مرخّصًا فارفعه واختر «خط الثلث المرفوع»؛ يُحفظ على هذا الجهاز فقط.</small></div><div class="fld w2"><div class="fsamp" id="fsamp" style="font-family:${tfStack(CD.print.tfont)}">عقد اتفاق أتعاب محاماة</div></div>`;
const notifBox=()=>{setTimeout(()=>kbPushRefresh(),0);return `<div class="fld w2"><label>إشعارات الهاتف الخارجية (الجلسات والمهام)</label><div class="bar"><span id="pushSt">الحالة: جارٍ الفحص…</span><button type="button" class="btn o s" onclick="kbPushEnable()">تفعيل إشعارات هذا الجهاز</button><button type="button" class="btn o s" onclick="kbPushTest()">إرسال إشعار تجريبي</button></div><small>تصلك حتى والبرنامج مقفول: 7 مساءً بجلسات ومهام الغد، و9 صباحًا بجلسات ومهام اليوم والمتأخرة (بتوقيت القاهرة). إشعار مستقل لكل جلسة برقم القضية يفتحها عند الضغط، وإشعار مهام مستقل يفتح المهام المستحقة، دون أسماء موكلين. فعّلها مرة واحدة على كل جهاز. ولا يُرسل واتساب تلقائيًا أبدًا: تفتح المحادثة بنصّك وتضغط إرسال بنفسك.</small></div>`};
const tplF=(k,l)=>sf('wa.'+k,l,'area',{rows:6,w:1,h:`<a href="#" onclick="setDefTpl('${k}');return false">استعادة النص الافتراضي لهذا القالب</a>`});
const typesList=()=>String(CD.ses.types||'').split('\n').map(x=>x.trim()).filter(Boolean);
const SEC={
office:()=>sf('office.name','اسم المكتب (الترويسة)')+sf('office.full','اسم المكتب الرسمي (واتساب والإيصالات)')+sf('ses.lawyer','اسم المحامي (العقود والقضايا الجديدة)')+sf('office.city','المدينة')+sf('office.role','الصفة والمؤهلات (تحت اسم المكتب في الترويسة)','area',{rows:2,w:1})+sf('office.addr','العنوان','area',{rows:2,w:1})+sf('office.tel','أرقام التواصل')+sf('office.email','البريد الإلكتروني')+simg('office.logo','الشعار (اختياري)','يظهر أعلى الترويسة المكتوبة. يُفضَّل PNG بخلفية شفافة.')+simg('office.head','صورة ترويسة كاملة (اختياري)','إن رفعتها حلّت محل الترويسة المكتوبة في كل المطبوعات (بعرض الصفحة).'),
print:()=>sf('print.size','مقاس الورق','sel',{o:[['A4','A4 (موصى به)'],['A5','A5'],['Letter','Letter']]})+sf('print.mar','هوامش الصفحة (مم)','num',{min:5,max:30})+sf('print.fs','حجم الخط عند الطباعة (نقطة)','num',{min:9,max:20,step:.5,h:'ما فوق 16 قد يزيد عدد الصفحات، خاصة في العقود.'})+sf('print.fw','سماكة خط النص عند الطباعة','sel',{o:[[400,'عادي'],[700,'عريض (Bold)']]})+sf('print.lh','تباعد الأسطر','num',{min:1.2,max:2.4,step:.05,h:'القيمة الأقل تضغط النص وتمنع خروج العقد إلى صفحة ثانية (الموصى به من 1.5 إلى 1.7).'})+sf('print.tfont','خط عناوين العقود (الثلث)','sel',{w:1,o:[['katibeh','كاتبيه — نسخ بلمسات ثلث (الافتراضي)'],['ruqaa','عارف رقعة'],['amiri','أميري — نسخ كلاسيكي'],['cairo','القاهرة — عصري'],['custom','خط الثلث المرفوع من جهازي']]})+fontBox()+sf('print.tall','تطبيق خط الثلث على عناوين كل النماذج (وليس العقد فقط)','chk')+sf('print.hdr','طباعة الترويسة (اسم المكتب) أعلى الصفحة','chk',{h:'عطّلها إذا كنت تطبع على ورق عليه الترويسة جاهزة.'})+sf('print.hs','مساحة محجوزة للترويسة المطبوعة (مم)','num',{min:0,max:60})+sf('print.ftr','طباعة التذييل (العنوان والهاتف)','chk')+sf('print.fsp','مساحة محجوزة للتذييل (مم)','num',{min:0,max:60})+sf('print.clauses','البنود الافتراضية لعقد الأتعاب (بند في كل سطر)','area',{rows:9,w:1}),
wa:()=>sf('rem.hour','ساعة ظهور تنبيه جلسات الغد داخل التطبيق (باليوم السابق للجلسة)','sel',{o:[...Array(24).keys()].map(h=>[h,(h%12||12)+':00 '+(h>=12?'م':'ص')])})+sf('wa.cc','مفتاح الدولة لأرقام الهاتف (مصر 20)')+notifBox()+`<div class="fld w2"><small style="line-height:1.9">المتغيرات المتاحة في القوالب: <b>{client}</b> اسم العميل · <b>{office}</b> اسم المكتب · <b>{ref}</b> رقم القضية وموضوعها · <b>{where}</b> المحكمة والدائرة · <b>{date}</b> تاريخ الجلسة · <b>{day}</b> «الغد» أو «يوم» · <b>{olddate}</b> تاريخ الجلسة المؤجلة · <b>{newdate}</b> الجلسة الجديدة · <b>{req}</b> المطلوب · <b>{decision}</b> القرار · <b>{details}</b> تفاصيل القرار · <b>{todo}</b> المطلوب قبل الجلسة القادمة. وأي سطر داخل <b>[[ ]]</b> يُحذف تلقائيًا إذا كان أحد متغيراته فارغًا.</small></div>`+tplF('remind','قالب تذكير بجلسة')+tplF('postpone','قالب تأجيل (مع موعد جديد)')+tplF('postponeNo','قالب تأجيل (دون موعد جديد)')+tplF('decision','قالب قرار الجلسة'),
ses:()=>sf('ses.ctype','نوع القضية الافتراضي للقضايا الجديدة','sel',{o:typesList().map(x=>[x,x])})+sf('ses.cstatus','حالة القضية الافتراضية','sel',{o:ST.map(x=>[x,x])})+sf('ses.types','أنواع القضايا (نوع في كل سطر)','area',{rows:6,w:1,h:'تظهر في نموذج القضية والتقارير. حذف نوع لا يحذف القضايا الموجودة به.'})+sf('ses.weekDays','نطاق «جلسات الأسبوع» (عدد الأيام من اليوم)','num',{min:1,max:30})+sf('ses.defTab','التبويب الافتتاحي في صفحة الجلسات','sel',{o:[['tom','جلسات الغد'],['week','جلسات الأسبوع'],['nod','بدون ملاحظات أو قرارات'],['all','كل الجلسات']]})+sf('ses.autoPend','نقل الجلسة التي حلّ موعدها ولم يُسجَّل قرارها تلقائيًا إلى قائمة «بدون ملاحظات أو قرارات»','chk')+sf('ses.tpri','أولوية المهمة الافتراضية','sel',{o:['عالية','متوسطة','منخفضة'].map(x=>[x,x])})+sf('ses.tstat','حالة المهمة الافتراضية','sel',{o:['جديدة','قيد التنفيذ'].map(x=>[x,x])})+sf('ses.dueDays','المهام «المستحقة» تشمل المتأخرة واليوم وما يستحق خلال (أيام)','num',{min:0,max:60,h:'تظهر في لوحة التحكم وتبويب «المستحقة» في صفحة المهام.'}),
data:()=>{let lb='';try{lb=localStorage.getItem('kb_lastbk')||''}catch(e){}
return `<div class="w2">${bkCard()}<h3 style="margin:0 0 6px">نسخة احتياطية كاملة</h3><p style="margin:0 0 8px;color:var(--mu);font-size:13.5px">تشمل العملاء والقضايا والجلسات والمهام والحسابات والإعدادات. ${lb?'آخر نسخة نزّلتها من هذا الجهاز: <b>'+esc(lb)+'</b>.':'لم تُنزَّل نسخة من هذا الجهاز بعد.'}</p><div class="bar"><button class="btn gd" onclick="bkDownload()">⬇ تنزيل نسخة احتياطية (JSON)</button><button class="btn" onclick="bkFull()">⬇ نسخة كاملة مع المستندات (ZIP)</button><button class="btn o" onclick="bkAutoList()">🗂 النسخ التلقائية على السحابة</button><label class="btn o" style="display:inline-block;margin:0;cursor:pointer">⬆ استيراد نسخة من ملف<input type="file" id="bkFile" accept=".json,application/json" style="display:none"></label></div></div>
<div class="w2" style="margin-top:14px"><h3 style="margin:0 0 6px">تصدير الجداول (يُفتح في Excel)</h3><div class="bar">${[['clients','العملاء'],['cases','القضايا'],['sessions','الجلسات'],['tasks','المهام'],['pays','التحصيلات'],['exps','المصروفات']].map(([k,l])=>`<button class="btn o s" onclick="csvExport('${k}')">${l}</button>`).join('')}</div></div>
<div class="w2"><details class="dt" ontoggle="bkTxt(this)"><summary>النسخ والاستعادة بالنص</summary><p style="color:var(--mu);font-size:13.5px">يُولَّد نص النسخة عند فتح هذا القسم فقط (يحوي بيانات العملاء كاملة، فلا تتركه مفتوحًا ولا تشاركه). أو الصق نسخة سابقة لاستعادتها.</p><textarea id="bk" rows="7"></textarea><div class="bar" style="margin-top:8px"><button class="btn" onclick="restore()">استعادة من النص</button></div></details></div>
<div class="w2"><h3 style="margin:10px 0 6px">سجل رسائل WhatsApp (تجهيز فقط، لا إرسال فعلي)</h3>${tbl(['التاريخ','النوع','القضية'],S.msgs.filter(x=>x.sid).map(x=>`<tr><td>${esc(x.at)}</td><td>${esc(x.type)}</td><td>${esc(cs(x.caseId))}</td></tr>`))}</div>`}
};
function settingsPage(){if(!CD){CD=clone(CFG);CDdirty=false}
const body=SEC[setTab]?SEC[setTab]():'';
const bar=setTab=='data'?'':`<div class="setbar"><b id="cfgst" style="color:${CDdirty?'var(--red)':'var(--g)'}">${CDdirty?'● تعديلات غير محفوظة':'✓ كل الإعدادات محفوظة'}</b><button class="btn gd" onclick="setSaveBtn()">💾 حفظ الإعدادات</button><button class="btn o" onclick="setUndo()">تراجع عن التعديلات</button><button class="btn o" onclick="setDefSec()">استعادة افتراضيات هذا القسم</button><button class="btn r s" onclick="setDefAll()">استعادة كل الافتراضيات</button></div>`;
return head('الإعدادات','')+`<div class="tabs">${SETSEC.map(([k,l])=>`<button class="tab ${setTab==k?'on':''}" onclick="setTab='${k}';render()">${l}</button>`).join('')}</div><div class="card"><div class="sg">${body}</div></div>${bar}`}
function cfgDirty(on){CDdirty=!!on;const b=document.getElementById('cfgst');if(b){b.textContent=on?'● تعديلات غير محفوظة':'✓ كل الإعدادات محفوظة';b.style.color=on?'var(--red)':'var(--g)'}}
async function setSaveBtn(){if(!CD)return;try{status('جارٍ حفظ الإعدادات…');await cfgSave(CD)}catch(e){status('تعذّر حفظ الإعدادات (رفع الصورة إلى التخزين): '+(e.message||e),1);return}CD=null;CDdirty=false;render();status('تم حفظ الإعدادات ✓')}
function setUndo(){CD=clone(CFG);CDdirty=false;render()}
async function setDefSec(){const m={office:['office'],print:['print'],wa:['wa','rem'],ses:['ses']}[setTab];if(!m||!await kbC('استعادة القيم الافتراضية لهذا القسم؟ لن تُعتمد إلا بعد الضغط على «حفظ الإعدادات».'))return;m.forEach(k=>CD[k]=clone(CFG_DEF[k]));cfgDirty(1);render()}
async function setDefAll(){if(!await kbC('استعادة كل الإعدادات إلى الافتراضي؟ لن تُعتمد إلا بعد الضغط على «حفظ الإعدادات». (لا تتأثر بيانات العملاء والقضايا).'))return;CD=clone(CFG_DEF);cfgDirty(1);render()}
function setDefTpl(k){CD.wa[k]=WA_DEF[k];cfgDirty(1);render()}
function fontUpload(f){if(f.size>3.5*1024*1024){alert('حجم الخط كبير (الحد 3.5 ميجابايت). استخدم نسخة WOFF2 أصغر.');return}
const fr=new FileReader();fr.onload=()=>{try{localStorage.setItem('kb_tfont',fr.result)}catch(e){alert('تعذّر حفظ الخط على هذا الجهاز (المساحة ممتلئة).');return}cfgFont();if(CD){CD.print.tfont='custom';cfgDirty(1)}render();status('تم رفع الخط ✓ احفظ الإعدادات لاعتماد الاختيار')};fr.readAsDataURL(f)}
function fontClear(){try{localStorage.removeItem('kb_tfont')}catch(e){}cfgFont();if(CD&&CD.print.tfont=='custom'){CD.print.tfont='katibeh';cfgDirty(1)}render()}
document.addEventListener('input',e=>{const el=e.target,p=el.dataset&&el.dataset.p;if(!p||!CD)return;ssp(CD,p,el.type=='checkbox'?el.checked:el.value);cfgDirty(1);if(p=='print.tfont'){const f=document.getElementById('fsamp');if(f)f.style.fontFamily=tfStack(el.value)}});
document.addEventListener('change',async e=>{const el=e.target;if(!el||!el.dataset&&!el.id)return;
if(el.dataset&&el.dataset.img&&el.files&&el.files[0]&&CD){const p=el.dataset.img;try{ssp(CD,p,await readImg(el.files[0],p=='office.head'?1600:500,p=='office.head'?'image/jpeg':'image/png'));cfgDirty(1);render()}catch(x){alert('تعذّر قراءة الصورة')}}
else if(el.id=='fontUp'&&el.files&&el.files[0])fontUpload(el.files[0]);
else if(el.id=='bkFile'&&el.files&&el.files[0]){bkFile(el.files[0]);el.value=''}});
window.addEventListener('beforeunload',e=>{if(CDdirty){e.preventDefault();e.returnValue=''}});

/* ===== النسخ الاحتياطي والتصدير ===== */
function dl(name,text,mime){const b=new Blob([text],{type:mime||'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600)}
function bkDownload(){dl('KB-backup-'+d(0)+'.json',JSON.stringify({app:'kb-legal-office',version:2,at:new Date().toISOString(),data:S},null,1),'application/json');try{localStorage.setItem('kb_lastbk',d(0))}catch(e){}status('تم تنزيل النسخة الاحتياطية ✓');render()}
function bkApply(v){if(v&&v.data&&!v.clients)v=v.data;if(!v||!Array.isArray(v.clients)||!Array.isArray(v.cases))throw 0;
const n=Object.assign({clients:[],cases:[],sessions:[],tasks:[],pays:[],exps:[],msgs:[]},v);for(const k of Object.keys(TB))if(!Array.isArray(n[k]))n[k]=[];
kbC(`ستُستبدل بيانات النظام الحالية بمحتوى النسخة (${n.clients.length} عميل، ${n.cases.length} قضية، ${n.sessions.length} جلسة). ما ليس في النسخة سيُحذف من القاعدة. هل تريد المتابعة؟`).then(async ok=>{if(!ok)return;
if(await kbC('هل تريد تنزيل نسخة من البيانات الحالية أولًا كإجراء احتياطي؟',{danger:false}))bkDownload();
const keep=cfgRec();S=idClean(n);if(!cfgRec()&&keep)S.msgs.push(keep);cfgLoad();CD=null;CDdirty=false;save();render();alert('تمت الاستعادة')}).catch(e=>status('تعذّرت الاستعادة: '+(e&&e.message||e),1))}
function bkFile(f){const fr=new FileReader();fr.onload=()=>{try{bkApply(JSON.parse(fr.result))}catch(e){alert('الملف غير صالح أو ليس نسخة احتياطية من هذا النظام.')}};fr.readAsText(f)}
function csvExport(k){const M={
clients:[['الاسم',x=>x.name],['الرقم القومي',x=>x.nid],['الهاتف',x=>x.phone],['هاتف بديل',x=>x.phone2],['العنوان',x=>x.addr],['البريد',x=>x.email],['تاريخ التسجيل',x=>x.reg],['ملاحظات',x=>x.notes]],
cases:[['رقم القضية',x=>x.no],['السنة',x=>x.year],['النوع',x=>x.type],['المحكمة',x=>x.court],['الدائرة',x=>x.circuit],['العميل',x=>cl(x.client)],['الخصوم',x=>x.opp],['صفة الموكل',x=>x.role],['الموضوع',x=>x.subject],['تاريخ القيد',x=>x.reg],['المحامي',x=>x.lawyer],['الحالة',x=>x.status],['الأتعاب',x=>x.fee],['المحصّل',x=>paid(x.id)],['المتبقي',x=>(+x.fee||0)-paid(x.id)],['آخر إجراء',x=>x.last],['ملاحظات',x=>x.notes]],
sessions:[['التاريخ',x=>x.date],['القضية',x=>cs(x.caseId)],['العميل',x=>cl((S.cases.find(c=>c.id==x.caseId)||{}).client)],['المطلوب',x=>x.req],['المستندات',x=>x.docs],['منتهية',x=>x.done?'نعم':'لا'],['القرار',x=>x.result],['الجلسة التالية',x=>x.next],['ملاحظات',x=>x.notes]],
tasks:[['التصنيف',x=>tcat(x)],['التسلسل',x=>isAdm(x)?admNo(x):''],['نوع المهمة',x=>x.type||''],['المهمة',x=>x.title],['العميل',x=>cl(x.client)],['القضية',x=>x.caseId?cs(x.caseId):''],['الاستحقاق',x=>x.due],['الأولوية',x=>x.pri],['الحالة',x=>x.status],['ملاحظات',x=>x.notes]],
pays:[['التاريخ',x=>x.date],['القضية',x=>cs(x.caseId)],['المبلغ',x=>x.amt],['الطريقة',x=>x.method],['ملاحظات',x=>x.notes]],
exps:[['التاريخ',x=>x.date],['القضية',x=>x.caseId?cs(x.caseId):''],['المبلغ',x=>x.amt],['النوع',x=>x.cat],['على حساب',x=>x.kind],['البيان',x=>x.notes]]}[k];
if(!M)return;const q2=v=>{let s=String(v==null?'':v);if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
dl('KB-'+k+'-'+d(0)+'.csv','﻿'+[M.map(c=>q2(c[0])).join(','),...S[k].map(x=>M.map(c=>q2(c[1](x))).join(','))].join('\r\n'),'text/csv;charset=utf-8')}

function status(m,bad){const e=document.getElementById('st');e.textContent=m;e.className=bad?'bad':'';e.style.display=m?'block':'none';if(m&&!bad)setTimeout(()=>{if(e.textContent==m)e.style.display='none'},2500)}
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x=='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,i)=>(o[i]=x[i],o),{}):x);
let edits=0,pending=0,fail=false;
let hasUA=false,loadOK=false,snapUA={};
async function probeUA(){try{const {error}=await sb.from('clients').select('id,updated_at').limit(1);hasUA=!error}catch(e){hasUA=false}}
const selCols=()=>hasUA?'id,data,updated_at':'id,data';
async function fetchAll(){const S2={},sn2={},ua2={};
const res=await Promise.all(Object.entries(TB).map(async([k,tb])=>{let rows=[],f=0,total=null;
for(;;){const {data,error,count}=await sb.from(tb).select(selCols(),f?{}:{count:'exact'}).order('id').range(f,f+999);if(error)throw error;if(!f)total=count;rows=rows.concat(data);if(data.length<1000)break;f+=1000}
if(total!=null&&rows.length<total)throw new Error('تحميل غير مكتمل لجدول '+tb+' ('+rows.length+' من '+total+')');
return[k,rows]}));
const by=Object.fromEntries(res);
for(const k of Object.keys(TB)){const rows=by[k];S2[k]=rows.map(r=>r.data);sn2[k]=Object.fromEntries(rows.map(r=>[r.id,JSON.stringify(r.data)]));ua2[k]=Object.fromEntries(rows.map(r=>[r.id,r.updated_at||'']))}
return{S2,sn2,ua2}}
const suspicious=r=>Object.keys(TB).some(k=>S[k].length>=5&&r.S2[k].length===0);
function idClean(o){const f=v=>typeof v=='string'?v.replace(/[^\w\-]/g,''):v;['clients','cases','sessions','tasks','pays','exps','msgs'].forEach(k=>(o&&o[k]||[]).forEach(r=>{if(r&&typeof r=='object')['id','caseId','client','sid'].forEach(f2=>{if(f2 in r)r[f2]=f(r[f2])})}));return o}
function applyAll(r){S=idClean(r.S2);snap=r.sn2;snapUA=r.ua2;loadOK=true;kbLastLoad=Date.now()}
async function loadAll(){let p=fetchAll(),hc=false;try{hc=localStorage.getItem('kb_hascache')==='1'}catch(e){}
if(hc)p=Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout: الاتصال بطيء جدًا')),20000))]);
applyAll(await p)}
/* دمج ثلاثي على مستوى الحقول: b=النسخة المحمّلة، m=تعديلي، t=ما على القاعدة الآن */
function merge3(b,m,t){const o={},cf=[];b=b||{};
for(const k of new Set([...Object.keys(b),...Object.keys(m),...Object.keys(t)])){const eb=canon(b[k]),em=canon(m[k]),et=canon(t[k]);let v;
if(em===et)v=m[k];else if(em===eb)v=t[k];else if(et===eb)v=m[k];else{cf.push(k);v=m[k]}
if(v!==undefined)o[k]=v}
return{o,cf}}
/* الحفظ: يكتب السجلات المتغيرة فقط، ويدمج الحقول مع تعديلات الأجهزة الأخرى، ولا يحذف إلا سجلًا كان محمّلًا ثم حُذف هنا */
async function push(){
if(!loadOK)throw new Error('البيانات لم تُحمَّل من القاعدة؛ أُوقف الحفظ لحماية بياناتك. أعد تحميل الصفحة.');
let conflict=false;const v0=edits;
for(const [k,t] of Object.entries(TB)){const cur={};S[k].forEach(x=>cur[rid(x)]=x);
let up=[];for(const id in cur){if(snap[k][id]!==JSON.stringify(cur[id]))up.push({id,data:cur[id]})}
let del=Object.keys(snap[k]).filter(id=>!(id in cur));
if(del.length>3&&!await kbC('سيتم حذف '+del.length+' سجلًا من جدول '+t+'. هل هذا مقصود؟\nإلغاء = عدم الحذف وإعادة تحميل البيانات من القاعدة.')){conflict=true;continue}
const chk=[...up.map(r=>r.id),...del].filter(id=>id in snap[k]);
if(chk.length){const srv={};
for(let i=0;i<chk.length;i+=100){const {data,error}=await sb.from(t).select(selCols()).in('id',chk.slice(i,i+100));if(error)throw error;data.forEach(r=>srv[r.id]=r)}
const changed=id=>{const s=srv[id];if(!s)return true;if(hasUA&&s.updated_at&&s.updated_at===snapUA[k][id])return false;return canon(s.data)!==canon(JSON.parse(snap[k][id]))};
const keepDel=del.filter(id=>srv[id]&&changed(id));
if(keepDel.length&&!await kbC('عُدِّل '+keepDel.length+' سجل في جدول '+t+' من جهاز آخر بعد أن حذفته هنا.\nموافق = حذفه رغم ذلك.\nإلغاء = الإبقاء عليه (تُعاد تحميله من القاعدة).')){del=del.filter(id=>!keepDel.includes(id));conflict=true}
const gone=[],mrg=[];
for(const r of up){if(!(r.id in snap[k])||!changed(r.id))continue;const s=srv[r.id];if(!s){gone.push(r.id);continue}
const x=merge3(JSON.parse(snap[k][r.id]),r.data,s.data);mrg.push({r,o:x.o,cf:x.cf,t:s.data})}
if(gone.length&&!await kbC('حُذف '+gone.length+' سجل في جدول '+t+' من جهاز آخر وقد عدّلته هنا.\nموافق = إعادة إنشائه بتعديلك.\nإلغاء = تركه محذوفًا.')){up=up.filter(r=>!gone.includes(r.id));S[k]=S[k].filter(x=>!gone.includes(rid(x)));gone.forEach(id=>{delete snap[k][id];delete snapUA[k][id]})}
const hard=mrg.filter(x=>x.cf.length);let theirs=false;
if(hard.length&&!await kbC('تعارضت تعديلاتك مع جهاز آخر على نفس الحقول في '+hard.length+' سجل (جدول '+t+').\nالحقول غير المتعارضة تُدمج تلقائيًا من الطرفين.\nموافق = اعتماد قيمك على الحقول المتعارضة.\nإلغاء = الاحتفاظ بقيم الجهاز الآخر لها.'))theirs=true;
for(const x of mrg){if(theirs)x.cf.forEach(f=>{if(x.t[f]===undefined)delete x.o[f];else x.o[f]=x.t[f]});
x.r.data=x.o;const i=S[k].findIndex(y=>rid(y)===x.r.id);if(i>=0)S[k][i]=x.o}}
if(up.length){let q=sb.from(t).upsert(up.map(r=>({id:r.id,data:r.data})));if(hasUA)q=q.select(t==='payments'?'id,updated_at,data':'id,updated_at');const {data,error}=await q;if(error)throw error;
/* القاعدة قد تغيّر رقم الإيصال منعًا للتكرار: نعتمد رقمها */
if(t==='payments'&&data)data.forEach(x=>{const r=up.find(y=>y.id===x.id);if(r&&x.data&&x.data.rno&&x.data.rno!==r.data.rno){Object.assign(r.data,{rno:x.data.rno,rseq:x.data.rseq});setTimeout(()=>{if(!document.querySelector('.modal'))render();status('رقم الإيصال كان مستعملًا فتغيّر إلى '+x.data.rno,1)},600)}});
up.forEach(r=>snap[k][r.id]=JSON.stringify(r.data));if(hasUA&&data)data.forEach(x=>snapUA[k][x.id]=x.updated_at)}
if(del.length){const {error}=await sb.from(t).delete().in('id',del);if(error)throw error;del.forEach(id=>{delete snap[k][id];delete snapUA[k][id]})}}
fail=false;
if(conflict&&edits===v0){applyAll(await fetchAll());if(!CDdirty)cfgLoad();render();status('تم تحميل أحدث نسخة من القاعدة',1);kbCacheSave();return}
status('تم الحفظ في القاعدة ✓');kbCacheSave()}
function save(){if(!ready)return;if(!loadOK){if(OFFLINE){offBlocked();return}status('⚠ لم يُحفظ التعديل: البيانات لم تُحمَّل بنجاح. أعد تحميل الصفحة.',1);return}
edits++;pending++;busy=busy.then(push).catch(e=>{fail=true;status('تعذّر الحفظ السحابي: '+e.message+' — ستُعاد المحاولة عند عودة الاتصال أو عند الحفظ التالي',1)}).then(()=>{pending--})}
window.addEventListener('online',()=>{if(ready&&fail)save()});
window.addEventListener('beforeunload',e=>{if(pending>0||fail){e.preventDefault();e.returnValue=''}});
let loadFail='',startBusy=false;
async function start(){if(startBusy)return;startBusy=true;ready=false;loadOK=false;OFFLINE=false;kbOffBar(0);window.kbSplash&&kbSplash.msg('جارٍ تحميل بياناتك…');status('جارٍ تحميل البيانات…');
try{await probeUA();await loadAll()}catch(e){loadFail=e.message||String(e);if(kbIsNet(e)){const rec=await kbCacheGet();if(rec&&rec.S){startOffline(rec,true);return}}status('تعذّر التحميل: '+loadFail,1);startBusy=false;render();window.kbSplash&&kbSplash.hide();return}
loadFail='';cfgLoad();sTab=CFG.ses.defTab||'tom';ready=true;startBusy=false;render();kbHashAlerts();kbPushRefresh(true);status('');window.kbSplash&&kbSplash.hide();kbCacheSave();kbFontsLater();
if(legacyImg){legacyImg=false;cfgSave(CFG).catch(e=>console.warn('تعذّر نقل الشعار إلى التخزين',e))}
schedBackup()}
async function logout(){closeSide();try{const r=await sb.auth.signOut();if(r&&r.error)await sb.auth.signOut({scope:'local'})}catch(e){try{await sb.auth.signOut({scope:'local'})}catch(e2){}}OFFLINE=false;kbOffBar(0);await kbCacheClear();ready=false;loadOK=false;loadFail='';clearInterval(bkTimer);bkTimer=null;S={clients:[],cases:[],sessions:[],tasks:[],pays:[],exps:[],msgs:[]};snap={};render();loginUI()}
function loginUI(msg){window.kbSplash&&kbSplash.hide();document.querySelectorAll('.login').forEach(x=>x.remove());const d=document.createElement('div');d.className='login';
d.innerHTML=`<div class="mb"><h3 style="text-align:center">⚖ مكتب كرم البربري</h3><p style="text-align:center;color:var(--mu);margin:0 0 8px">تسجيل الدخول</p>${msg?`<div class="note">${msg}</div>`:'<form id="lf"><label>البريد الإلكتروني</label><input id="le" type="email" autocomplete="username" required><label>كلمة المرور</label><input id="lp" type="password" autocomplete="current-password" required><div class="bar" style="margin-top:14px"><button class="btn" style="width:100%">دخول</button></div><p id="lm" style="color:var(--red);font-size:13px"></p></form>'}</div>`;
document.body.appendChild(d);const f=d.querySelector('#lf');if(f)f.onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.signInWithPassword({email:d.querySelector('#le').value,password:d.querySelector('#lp').value});if(error){d.querySelector('#lm').textContent='بيانات الدخول غير صحيحة';return}d.remove();start()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!ready||OFFLINE)return;if(Date.now()-kbLastLoad<45000)return;busy=busy.then(async()=>{const v=edits,r=await fetchAll();if(edits!==v||fail||document.querySelector('.modal'))return;if(suspicious(r)){status('⚠ التحميل أعاد جداول فارغة بشكل غير متوقع؛ لم يُستبدل ما على الشاشة. أعد تسجيل الدخول إن استمرت المشكلة.',1);return}applyAll(r);if(!CDdirty)cfgLoad();render();kbCacheSave()}).catch(()=>{})});
function seed(){const c=[{id:'c1',name:'محمود عبد الفتاح السيد',nid:'29001010100001',phone:'01000000001',phone2:'',addr:'المحلة الكبرى، الغربية',email:'',reg:d(-200),notes:'عميل تجريبي'},
{id:'c2',name:'سمر إبراهيم حسن',nid:'29202020200002',phone:'01100000002',phone2:'01200000002',addr:'طنطا',email:'samar@example.com',reg:d(-120),notes:''},
{id:'c3',name:'شركة النيل للتجارة',nid:'',phone:'01500000003',phone2:'',addr:'المحلة الكبرى',email:'',reg:d(-90),notes:'شركة وهمية للتجربة'},
{id:'c4',name:'هالة مصطفى علي',nid:'28803030300003',phone:'01000000004',phone2:'',addr:'كفر الزيات',email:'',reg:d(-30),notes:''}];
const k=[{id:'k1',no:'1254',year:'2026',type:'مدني',court:'محكمة المحلة الكلية',circuit:'الدائرة 5 مدني',client:'c1',opp:'خالد رمضان',role:'مدعي',subject:'صحة ونفاذ عقد بيع',reg:d(-150),lawyer:'كرم البربري',status:'متداولة',last:'تقديم مذكرة دفاع',notes:'',fee:30000,timeline:[{t:d(-150),x:'قيد الدعوى'},{t:d(-60),x:'تقديم مذكرة دفاع'}]},
{id:'k2',no:'88',year:'2026',type:'أسرة وأحوال شخصية',court:'محكمة الأسرة بالمحلة',circuit:'الدائرة 2 أسرة',client:'c2',opp:'أحمد فؤاد',role:'مدعية',subject:'نفقة',reg:d(-100),lawyer:'كرم البربري',status:'مؤجلة',last:'التأجيل للمستندات',notes:'',fee:12000,timeline:[{t:d(-100),x:'قيد الدعوى'}]},
{id:'k3',no:'3310',year:'2025',type:'تجاري',court:'المحكمة الاقتصادية بطنطا',circuit:'الدائرة 1',client:'c3',opp:'شركة الدلتا',role:'مدعى عليها',subject:'مطالبة مالية',reg:d(-300),lawyer:'كرم البربري',status:'محجوزة للحكم',last:'حجز للحكم',notes:'',fee:50000,timeline:[{t:d(-300),x:'قيد الدعوى'}]},
{id:'k4',no:'412',year:'2026',type:'عمالي',court:'محكمة المحلة الجزئية',circuit:'عمالي 3',client:'c4',opp:'مصنع الأمل',role:'مدعية',subject:'مستحقات نهاية خدمة',reg:d(-40),lawyer:'كرم البربري',status:'متداولة',last:'قيد الدعوى',notes:'',fee:9000,timeline:[{t:d(-40),x:'قيد الدعوى'}]},
{id:'k5',no:'77',year:'2024',type:'ميراث',court:'محكمة المحلة الكلية',circuit:'الدائرة 7',client:'c1',opp:'ورثة المرحوم س.ع',role:'مدعي',subject:'قسمة تركة',reg:d(-500),lawyer:'كرم البربري',status:'منتهية',last:'صدور الحكم',notes:'',fee:20000,timeline:[{t:d(-500),x:'قيد الدعوى'},{t:d(-20),x:'صدور الحكم'}]}];
const s=[{id:'s1',caseId:'k1',date:d(0),req:'سماع الشهود',docs:'أصل العقد',notes:'',done:false},{id:'s2',caseId:'k2',date:d(1),req:'تقديم مستندات الدخل',docs:'شهادة مرتب',notes:'',done:false},
{id:'s3',caseId:'k4',date:d(6),req:'الاطلاع والرد',docs:'',notes:'',done:false},{id:'s4',caseId:'k3',date:d(14),req:'النطق بالحكم',docs:'',notes:'',done:false},{id:'s5',caseId:'k1',date:d(-60),req:'نظر',docs:'',notes:'',done:true,result:'تأجيل للشهود',next:d(0)}];
const t=[{id:'t1',title:'إعداد مذكرة دفاع',client:'c1',caseId:'k1',due:d(0),pri:'عالية',status:'قيد التنفيذ',notes:''},{id:'t2',title:'استخراج شهادة من الجدول',client:'c2',caseId:'k2',due:d(-2),pri:'متوسطة',status:'جديدة',notes:''},
{id:'t3',title:'التواصل مع العميل',client:'c4',caseId:'k4',due:d(3),pri:'منخفضة',status:'جديدة',notes:''},{id:'t4',title:'متابعة تنفيذ الحكم',client:'c1',caseId:'k5',due:d(-5),pri:'عالية',status:'جديدة',notes:''}];
const p=[{id:'p1',caseId:'k1',date:d(-140),amt:10000,method:'نقدًا',notes:'دفعة أولى'},{id:'p2',caseId:'k3',date:d(-280),amt:30000,method:'تحويل بنكي',notes:''},{id:'p3',caseId:'k2',date:d(-90),amt:5000,method:'نقدًا',notes:''},{id:'p4',caseId:'k5',date:d(-400),amt:20000,method:'نقدًا',notes:'سداد كامل'}];
const e=[{id:'e1',caseId:'k1',date:d(-100),amt:450,kind:'نيابة عن العميل',notes:'رسوم تقديم'},{id:'e2',caseId:'',date:d(-10),amt:1200,kind:'مصروف للمكتب',notes:'مطبوعات وأوراق'},{id:'e3',caseId:'k3',date:d(-200),amt:800,kind:'نيابة عن العميل',notes:'أتعاب خبير'}];
return{clients:c,cases:k,sessions:s,tasks:t,pays:p,exps:e,msgs:[]}}


const cl=id=>(S.clients.find(x=>x.id==id)||{}).name||'—';
const cs=id=>{const k=S.cases.find(x=>x.id==id);return k?`${k.no}/${k.year} – ${k.subject}${k.degree&&k.degree!='أول درجة'?' ('+k.degree+')':''}`:'—'};
const paid=id=>S.pays.filter(p=>p.caseId==id).reduce((a,b)=>a+ +b.amt,0);
let today=d(0);

// ---- schemas
const arCol=new Intl.Collator('ar',{sensitivity:'base',numeric:true});
const clSorted=()=>S.clients.slice().sort((a,b)=>arCol.compare(nz(a.name).trim(),nz(b.name).trim())||arCol.compare(String(a.name||''),String(b.name||'')));
const caseOpts=()=>S.cases.map(k=>[k.id,cs(k.id)]),cliOpts=()=>clSorted().map(c=>[c.id,c.name]);
const E={
clients:{t:'عميل',f:[['name','الاسم بالكامل','text',1],['nid','الرقم القومي'],['phone','رقم الهاتف','text',1],['phone2','هاتف بديل'],['addr','العنوان'],['email','البريد الإلكتروني'],['reg','تاريخ التسجيل','date'],['notes','ملاحظات المكتب','area']],def:()=>({reg:today})},
cases:{t:'قضية',f:[['no','رقم القضية','text',1],['year','السنة القضائية','text',1],['degree','درجة التقاضي','sel',1,DEGS],['parent','القضية الأصلية (للاستئناف / النقض / التنفيذ)','sel',0,caseOpts],['type','النوع','sel',0,TYPES],['court','المحكمة'],['circuit','الدائرة'],['client','العميل','sel',1,cliOpts],['opp','الخصوم'],['role','صفة الموكل'],['subject','موضوع القضية','text',1],['reg','تاريخ القيد','date'],['lawyer','المحامي المسؤول'],['status','الحالة','sel',0,ST],['fee','الأتعاب المتفق عليها (ج.م)','number'],['notes','ملاحظات قانونية','area']],def:()=>({degree:'أول درجة',parent:'',year:new Date().getFullYear(),type:CFG.ses.ctype,status:CFG.ses.cstatus,reg:today,lawyer:CFG.ses.lawyer,fee:0,timeline:[]})},
sessions:{t:'جلسة',f:[['caseId','القضية','sel',1,caseOpts],['date','تاريخ الجلسة','date',1],['req','المطلوب في الجلسة'],['docs','المستندات المطلوب تحضيرها'],['notes','ملاحظات','area']],def:()=>({date:today,done:false})},
tasks:{t:'مهمة',f:[['title','عنوان المهمة','text',1],['client','العميل','sel',0,cliOpts],['caseId','القضية','sel',0,caseOpts],['due','تاريخ الاستحقاق','date',1],['pri','الأولوية','sel',0,['عالية','متوسطة','منخفضة']],['status','الحالة','sel',0,['جديدة','قيد التنفيذ','منجزة']],['notes','ملاحظات','area']],def:()=>({due:today,pri:CFG.ses.tpri,status:CFG.ses.tstat})},
pays:{t:'دفعة تحصيل',f:[['caseId','القضية','sel',1,caseOpts],['date','تاريخ التحصيل','date',1],['amt','المبلغ','number',1],['method','طريقة التحصيل','sel',0,['نقدًا','تحويل بنكي','شيك','محفظة إلكترونية']],['notes','ملاحظة / بيان','area']],def:()=>({date:today,method:'نقدًا'})},
exps:{t:'مصروف',f:[['caseId','القضية (اختياري)','sel',0,caseOpts],['date','تاريخ الإيداع / الصرف','date',1],['amt','قيمة المصروف','number',1],['cat','نوع المصروف','sel',0,['رسوم قضائية','أتعاب خبير','إعلان قضائي','انتقال','مطبوعات وتصوير','أخرى']],['kind','على حساب','sel',0,['مصروف للمكتب','نيابة عن العميل']],['pst','حالة السداد','sel',0,()=>[['مطلوب','مطلوب سداده'],['مسدد','مسدد']]],['pdate','تاريخ السداد','date'],['pmeth','طريقة السداد','sel',0,['نقدي','تحويل']],['notes','البيان','area']],def:()=>({date:today,kind:'مصروف للمكتب',pst:'مطلوب'})}
};
function modal(html){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="mb">${html}</div>`;m.onclick=e=>{if(e.target==m)m.remove()};document.body.appendChild(m);return m}
/* ---- اختيار العميل بأسلوب Notion (بحث + إنشاء سريع دون إغلاق نموذج القضية) ---- */
function cbxHtml(v){const cn=(S.clients.find(x=>x.id==v)||{}).name||'';return `<div class="cbw"><div class="cbx"><input type="hidden" name="client" value="${esc(v)}"><input type="text" id="cbi" class="cbi" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="cbl" placeholder="ابحث عن عميل أو أضف جديدًا…" value="${esc(cn)}"><div class="cbl" id="cbl" role="listbox" hidden></div></div><button type="button" class="btn o gcb" id="cbq" title="إضافة عميل جديد دون إغلاق نموذج القضية">+ عميل</button></div>`}
function cbxInit(m){const hid=m.querySelector('input[name="client"]'),inp=m.querySelector('#cbi'),lst=m.querySelector('#cbl'),qb=m.querySelector('#cbq');if(!hid||!inp||!lst)return;
let act=0;
const nm=()=>hid.value?'':inp.value.trim();
const close=()=>{lst.hidden=true;inp.setAttribute('aria-expanded','false')};
const pick=id=>{const c=S.clients.find(x=>x.id==id);if(!c)return;hid.value=c.id;inp.value=c.name;close();m.dataset.dirty='1'};
const addNew=()=>{const name=nm();close();const nr={id:uid(),...E.clients.def(),name};openForm('clients',nr,()=>{pick(nr.id)})};
const paint=()=>{lst.querySelectorAll('.cbo,.cba').forEach((el,i)=>{const on=i==act;el.classList.toggle('on',on);el.setAttribute('aria-selected',on?'true':'false');if(on)el.scrollIntoView({block:'nearest'})})};
const open=()=>{const raw=hid.value?'':inp.value.trim(),q=nz(raw).trim();
const all=clSorted(),exact=q&&all.some(c=>nz(c.name).trim()==q);
const r=(q?all.filter(c=>nz([c.name,c.phone,c.phone2,c.nid].join(' ')).includes(q)):all).slice(0,50);
act=0;
let h=r.map(c=>`<button type="button" class="cbo" role="option" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${esc([c.phone,S.cases.filter(k=>k.client==c.id).length+' قضية'].filter(Boolean).join(' · '))}</small></button>`).join('');
if(!r.length)h+=`<div class="cbe">لا يوجد عميل مطابق</div>`;
h+=`<button type="button" class="cba" role="option" data-add="1">${raw&&!exact?`+ إضافة عميل: "${esc(raw)}"`:'+ إضافة عميل جديد'}</button>`;
lst.innerHTML=h;lst.hidden=false;inp.setAttribute('aria-expanded','true');paint();lst.scrollTop=0;try{lst.scrollIntoView({block:'nearest'})}catch(e){}};
inp.addEventListener('focus',()=>{if(!hid.value)open();else inp.select()});
inp.addEventListener('click',()=>{if(lst.hidden)open()});
inp.addEventListener('input',()=>{hid.value='';open()});
inp.addEventListener('keydown',e=>{const n=lst.querySelectorAll('.cbo,.cba').length;
if(e.key=='ArrowDown'){e.preventDefault();if(lst.hidden)open();else{act=(act+1)%n;paint()}}
else if(e.key=='ArrowUp'){e.preventDefault();if(lst.hidden)open();else{act=(act-1+n)%n;paint()}}
else if(e.key=='Enter'){if(!lst.hidden){e.preventDefault();const el=lst.querySelectorAll('.cbo,.cba')[act];if(el){if(el.dataset.add)addNew();else pick(el.dataset.id)}}else if(!hid.value)e.preventDefault()}
else if(e.key=='Escape'&&!lst.hidden){e.stopPropagation();close()}
else if(e.key=='Tab')close()});
lst.addEventListener('mousedown',e=>e.preventDefault());
lst.addEventListener('click',e=>{const el=e.target.closest('.cbo,.cba');if(!el)return;if(el.dataset.add)addNew();else pick(el.dataset.id)});
m.addEventListener('mousedown',e=>{if(!e.target.closest('.cbx'))close()});
inp.addEventListener('blur',()=>setTimeout(close,120));
qb.onclick=addNew}
function openForm(ent,rec,after){if(ent=='tasks')return taskForm(rec,after);const sc=E[ent];const isNew=!rec||!S[ent].some(x=>x.id==rec.id);rec=rec||{id:uid(),...sc.def()};
const WIDE=['subject','caseId','req','docs','title','addr','email'];
let h=`<h3>${isNew?'إضافة':'تعديل'} ${esc(sc.t)}</h3><form id="ff" class="ffg">`;
sc.f.forEach(([k,l,ty,req,o])=>{const v=esc(rec[k]);h+=`<div class="fld${ty=='area'||WIDE.includes(k)?' w2':''}"><label>${l}${req?' *':''}</label>`;
if(ent=='cases'&&k=='client')h+=cbxHtml(rec[k]);else if(ty=='sel'){const op=typeof o=='function'?o():o.map(x=>[x,x]);h+=`<select name="${k}">${ty=='sel'&&!req&&k!='pst'?'<option value="">—</option>':''}${op.map(([a,b])=>`<option value="${esc(a)}" ${rec[k]==a?'selected':''}>${esc(b)}</option>`).join('')}</select>`}
else if(ty=='area')h+=`<textarea name="${k}" rows="2">${v}</textarea>`;else h+=`<input name="${k}" type="${ty||'text'}" value="${v}" ${req?'required':''}>`;h+='</div>'});
if(ent=='cases'&&isNew)h+=`<div class="fsb"><h4>⌛ الجلسة الأولى (اختياري)</h4><p>إذا أدخلت تاريخ الجلسة تُنشأ الجلسة وتُربط بالقضية تلقائيًا عند الحفظ.</p><div class="fsg"><div class="fld"><label>تاريخ الجلسة</label><input name="fs_date" type="date"></div><div class="fld"><label>المطلوب في الجلسة</label><input name="fs_req"></div><div class="fld w2"><label>المستندات المطلوب تحضيرها</label><input name="fs_docs"></div></div></div>`;
h+=`<div class="bar fbar"><button class="btn">حفظ</button><button type="button" class="btn o" id="cx">إلغاء</button></div></form>`;
const m=modal(h);if(ent=='cases')m.firstChild.style.maxWidth='700px';if(ent=='clients'&&window.gcAttach)gcAttach(m);m.querySelector('#cx').onclick=()=>m.remove();if(ent=='cases')cbxInit(m);if(ent=='exps')expFormSync(m);
m.querySelector('#ff').onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(ev.target);let fs=null;
const exPrev=ent=='exps'?{pst:rec.pst}:null;sc.f.forEach(([k,,ty])=>{rec[k]=ty=='number'?+fd.get(k)||0:fd.get(k)});if(ent=='exps')expNorm(rec,exPrev);
if(ent=='cases'&&!rec.client){alert('اختر العميل من القائمة، أو أضف عميلًا جديدًا بالضغط على «+ إضافة عميل».');const ci=m.querySelector('#cbi');if(ci){ci.focus();ci.select()}return}
if(ent=='cases'&&rec.parent){let p=rec.parent,n=0;while(p&&n++<30){if(p==rec.id){alert('لا يمكن ربط القضية بنفسها أو بإحدى قضاياها اللاحقة.');return}p=(S.cases.find(x=>x.id==p)||{}).parent}}
if(ent=='clients'){const dg=v=>String(v||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\s\-]/g,'');rec.nid=dg(rec.nid);rec.phone=dg(rec.phone);rec.phone2=dg(rec.phone2);
const bn=rec.nid&&!/^[23]\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{7}$/.test(rec.nid),bp=[rec.phone,rec.phone2].filter(Boolean).some(p=>!/^(01[0125]\d{8}|\+?\d{8,15})$/.test(p));
if((bn||bp)&&!await kbC((bn?'الرقم القومي يجب أن يكون 14 رقمًا صحيحًا. ':'')+(bp?'رقم الهاتف غير صالح (مثال: 01012345678). ':'')+'هل تريد الحفظ رغم ذلك؟'))return}
if(ent=='pays'){const kc=S.cases.find(x=>x.id==rec.caseId);if(kc&&+kc.fee>0){const oth=S.pays.filter(p=>p.caseId==rec.caseId&&p.id!=rec.id).reduce((a,p)=>a+ +p.amt,0);if(oth+rec.amt>+kc.fee&&!await kbC('إجمالي التحصيلات ('+mt(oth+rec.amt)+') سيتجاوز الأتعاب المتفق عليها ('+mt(kc.fee)+'). هل تريد الحفظ؟'))return}}
if(ent=='clients'&&isNew){const dup=S.clients.find(c=>(rec.nid&&c.nid==rec.nid)||c.phone==rec.phone);if(dup&&!await kbC(`يوجد عميل مشابه: ${dup.name}. هل تريد الإضافة رغم ذلك؟`))return}
if(ent=='cases'&&isNew){const fsd=fd.get('fs_date')||'',fsr=(fd.get('fs_req')||'').trim(),fsx=(fd.get('fs_docs')||'').trim();
if(!fsd&&(fsr||fsx)){alert('أدخل تاريخ الجلسة الأولى، أو امسح بياناتها قبل الحفظ.');return}
const dk=S.cases.find(k=>k.no==rec.no&&k.year==rec.year&&(k.court||'')==(rec.court||''));if(dk&&!await kbC(`توجد قضية بنفس الرقم والسنة والمحكمة: ${cs(dk.id)}. هل تريد الإضافة رغم ذلك؟`))return;
rec.timeline=[{t:rec.reg||today,x:'قيد القضية'}];
if(fsd)fs={id:uid(),caseId:rec.id,date:fsd,req:fsr,docs:fsx,notes:'',done:false}}
const arr=S[ent];const i=arr.findIndex(x=>x.id==rec.id);if(ent=='pays'&&isNew)stampRno(rec);i<0?arr.push(rec):arr[i]=rec;if(fs)S.sessions.push(fs);save();m.remove();render();if(ent=='pays'&&isNew)offerReceipt(rec.id);after&&after()}}
async function del(ent,id){if(ent=='clients'){const n=S.cases.filter(k=>k.client==id).length;if(n){alert('لا يمكن حذف هذا العميل لأن لديه '+n+' قضية مرتبطة. احذف قضاياه أو انقلها إلى عميل آخر أولًا.');return}}if(await kbC('هل أنت متأكد من الحذف؟')){S[ent]=S[ent].filter(x=>x.id!=id);save();render()}}

// ---- helpers
const badge=s=>{const c=({'منتهية':'n','متداولة':'','مؤجلة':'w','محجوزة للحكم':'w','عالية':'x','منجزة':'n','منخفضة':'n','متأخرة':'x','قادمة':''}[s]??(String(s).startsWith('تمت')?'n':'w'));return `<span class="badge ${c}" data-st="${esc(s)}">${esc(s)}</span>`};
const tbl=(cols,rows,onclick)=>`<div class="tw"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${cols.length}" style="text-align:center;color:var(--mu)">لا توجد بيانات</td></tr>`}</tbody></table></div>`;
const overdue=()=>S.tasks.filter(t=>t.status!='منجزة'&&t.due<today);
const fin=()=>{const fees=S.cases.reduce((a,k)=>a+ +k.fee,0),rev=S.pays.reduce((a,b)=>a+ +b.amt,0),ex=S.exps.filter(x=>x.kind=='مصروف للمكتب').reduce((a,b)=>a+ +b.amt,0),cx=S.exps.filter(x=>x.kind!='مصروف للمكتب').reduce((a,b)=>a+ +b.amt,0);return{fees,rev,ex,cx,rem:fees-rev}};
let page='dash',q='',flt='',sTab='tom',tlFin=false,calM=new Date();calM.setDate(1);
const navStack=[];let histOK=false;try{history.replaceState({kb:0},'');histOK=true}catch(e){}
const CONF='لديك بيانات مكتوبة لم تُحفظ. هل تريد المغادرة وفقدانها؟';
function hist(){if(histOK)try{history.pushState({kb:1},'')}catch(e){histOK=false}}
function openSide(){const s=document.getElementById('side');if(s&&!s.classList.contains('open')){window.__sideUser=1;s.classList.add('open')}}
function closeSide(){const s=document.getElementById('side');if(s)s.classList.remove('open')}
function toggleSide(){const s=document.getElementById('side');if(s&&s.classList.contains('open'))closeSide();else openSide()}
/* تنقّل من القائمة: أغلق أولاً ودع الحركة تبدأ، ثم ارسم الصفحة بعد إطارين (بدون تقطّع) */
function navGo(k){const s=document.getElementById('side');if(s&&s.classList.contains('open')&&matchMedia('(max-width:800px)').matches){closeSide();requestAnimationFrame(()=>requestAnimationFrame(()=>go(k)))}else go(k)}
function closeModals(){document.querySelectorAll('.modal').forEach(x=>{if(x.id==='kbtOv')document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));else x.remove()})}
async function backTo(){if(document.querySelector('.modal[data-dirty="1"]')&&!await kbC(CONF)){hist();return false}closeModals();const s=navStack.pop();if(s){sTab=s.sTab;go(s.page,undefined,true)}else if(page!=='dash')go('dash',undefined,true);return true}
function goBack(){if(histOK&&navStack.length)history.back();else backTo()}
window.addEventListener('popstate',()=>{if(!navStack.length&&page==='dash')return;backTo()});
const go=async(p,f,back)=>{if(page==='settings'&&p!=='settings'&&CD){if(CDdirty&&!await kbC('لديك إعدادات معدّلة لم تُحفظ. هل تريد المغادرة وفقدانها؟')){if(back)hist();return}CD=null;CDdirty=false}if(!back&&page!==p){navStack.push({page,sTab});if(navStack.length>60)navStack.shift();hist()}page=p;if(/^(case|client):/.test(p))gsRecentSave(p);if(p==='trash')trashRows=null;q='';flt=f||'';if(p=='sessions'&&f)sTab=f;closeSide();render();const mn=document.getElementById('main');mn.classList.remove('pg');void mn.offsetWidth;mn.classList.add('pg');scrollTo(0,0)};
const ico=p=>'<svg class="ni" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+p+'</svg>';
const NAV=[['dash',ico('<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2" fill="#07392B" opacity=".55"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2" fill="#07392B" opacity=".55"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/>'),'لوحة التحكم'],['clients',ico('<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20c.6-3.6 3.2-5.4 6.5-5.4s5.9 1.8 6.5 5.4z"/><circle cx="17" cy="9" r="2.8" opacity=".55"/><path d="M16.2 14.7c2.9.2 4.8 1.9 5.3 5.3h-4.2c-.3-2.2-.6-3.9-1.1-5.3z" opacity=".55"/>'),'العملاء'],['cases',ico('<circle cx="12" cy="3.4" r="1.7"/><rect x="3" y="5.2" width="18" height="2" rx="1"/><rect x="11" y="5.2" width="2" height="13"/><path d="M5 7.2 2.2 13h5.6z"/><path d="M1.6 13a3.4 3.4 0 0 0 6.8 0z"/><path d="M19 7.2 16.2 13h5.6z"/><path d="M15.6 13a3.4 3.4 0 0 0 6.8 0z"/><rect x="7.5" y="18.2" width="9" height="2.4" rx="1.2"/>'),'القضايا'],['sessions',ico('<circle cx="12" cy="12" r="9"/><path d="M12 7.2a.9.9 0 0 1 .9.9v3.3l2.7 1.6a.9.9 0 1 1-.9 1.6l-3.2-1.9a.9.9 0 0 1-.4-.8V8.1a.9.9 0 0 1 .9-.9z" fill="#07392B"/>'),'الجلسات'],['calendar',ico('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17z" fill="#07392B" opacity=".55"/><rect x="7" y="2.8" width="2.2" height="4.4" rx="1.1"/><rect x="14.8" y="2.8" width="2.2" height="4.4" rx="1.1"/><circle cx="8" cy="14" r="1.3" fill="#07392B"/><circle cx="12" cy="14" r="1.3" fill="#07392B"/><circle cx="16" cy="14" r="1.3" fill="#07392B"/><circle cx="8" cy="17.4" r="1.3" fill="#07392B"/><circle cx="12" cy="17.4" r="1.3" fill="#07392B"/>'),'الأجندة'],['tasks',ico('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.4 2.7 2.7L16.4 9" fill="none" stroke="#07392B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),'المهام'],['fin',ico('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="3.1" fill="#07392B"/><circle cx="5.6" cy="9.2" r="1.1" fill="#07392B" opacity=".55"/><circle cx="18.4" cy="14.8" r="1.1" fill="#07392B" opacity=".55"/>'),'الحسابات'],['reports',ico('<path d="M6 2.5h8L19.5 8v13.5h-13.5z"/><path d="M14 2.5 19.5 8H14z" fill="#07392B" opacity=".55"/><rect x="8.6" y="11.4" width="6.8" height="1.9" rx=".95" fill="#07392B"/><rect x="8.6" y="15" width="6.8" height="1.9" rx=".95" fill="#07392B"/>'),'التقارير'],['weekly',ico('<rect x="4" y="12" width="4" height="7.5" rx="1.2" opacity=".55"/><rect x="10" y="5" width="4" height="14.5" rx="1.2"/><rect x="16" y="9" width="4" height="10.5" rx="1.2" opacity=".75"/><rect x="3" y="20.3" width="18" height="1.8" rx=".9"/>'),'ملخص أسبوعي'],['alerts',ico('<path d="M12 2.8a6.2 6.2 0 0 1 6.2 6.2c0 4.4 1.4 6 2.3 7H3.5c.9-1 2.3-2.6 2.3-7A6.2 6.2 0 0 1 12 2.8z"/><circle cx="12" cy="19.4" r="2.1"/>'),'التنبيهات'],['trash',ico('<rect x="8.8" y="2.8" width="6.4" height="2.6" rx="1.3"/><rect x="3" y="5.8" width="18" height="2.4" rx="1.2"/><path d="M5.4 9.6h13.2l-1 10.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8z"/><rect x="9" y="12.2" width="1.9" height="6" rx=".95" fill="#07392B"/><rect x="13.1" y="12.2" width="1.9" height="6" rx=".95" fill="#07392B"/>'),'سلة المحذوفات'],['settings',ico('<rect x="3" y="6" width="18" height="3" rx="1.5" opacity=".55"/><circle cx="9" cy="7.5" r="3.1"/><circle cx="9" cy="7.5" r="1.3" fill="#07392B"/><rect x="3" y="15" width="18" height="3" rx="1.5" opacity=".55"/><circle cx="15" cy="16.5" r="3.1"/><circle cx="15" cy="16.5" r="1.3" fill="#07392B"/>'),'الإعدادات']];
function nav(){document.getElementById('nav').innerHTML=NAV.map(([k,i,l])=>`<button class="${({client:'clients',case:'cases'}[page.split(':')[0]]||page.split(':')[0])==k?'on':''}" onclick="navGo('${k}')"><span class="nic">${i}</span>${l}${k=='alerts'&&alertsOn()&&(tom().length+admTom().length)?'<span class="nbadge">'+(tom().length+admTom().length)+'</span>':''}${k=='tasks'&&dueT().length?'<span class="nbadge">'+dueT().length+'</span>':''}</button>`).join('')}
const head=(t,ent,extra='')=>`<div class="top"><div class="bar"><h1 style="margin:0">${t}</h1></div><div class="bar">${extra}${ent?`<button class="btn gd" onclick="openForm('${ent}')">+ إضافة</button>`:''}</div></div>`;
const search=()=>`<input class="srch" placeholder="بحث…" value="${esc(q)}" oninput="q=this.value;render(true)">`;
const qi=x=>nz(x).includes(nz(q));
const m=s=>!q||qi(JSON.stringify(Object.values(s)));

// ---- pages
const P={
dash(){const f=fin(),o=overdue(),ts=S.sessions.filter(s=>!s.done&&s.date==today&&liveSes(s)),up=S.sessions.filter(s=>!s.done&&s.date>today&&liveSes(s)).sort((a,b)=>a.date>b.date?1:-1);
const cnt=s=>S.cases.filter(k=>k.status==s).length;
const sum=(key,title,main,rows)=>colCard(key,`<div class="card dsum"><h3>${title}</h3>${[main,...rows].map(([l,v,p,fl,bad],i)=>`<button type="button" class="${i?'dr':'dm'}${bad?' bad':''}" onclick="go('${p}','${fl||''}')"><span>${l}</span><b>${v}</b></button>`).join('')}</div>`);
const nd=nodL().length,tt=todayT().length;
const late=o.length;
const num=(l,v,p,fl,note)=>`<button type="button" class="stat" onclick="go('${p}','${fl}')"><small>${l}</small><b>${v}</b>${note?`<em>${note}</em>`:''}</button>`;
const cards=`<div class="grid dnums"><details class="stat"><summary><small>القضايا <span aria-hidden="true">▾</span></small><b>${S.cases.length}</b></summary>${[['المتداولة','متداولة'],['المؤجلة','مؤجلة'],['المنتهية','منتهية'],['كل القضايا','']].map(([l,v])=>`<button type="button" onclick="go('cases','${v}')"><span>${l}</span><b>${v?cnt(v):S.cases.length}</b></button>`).join('')}</details>${num('العملاء',S.clients.length,'clients','')}${num('جلسات اليوم',ts.length,'sessions','week',nd?'بدون قرار: '+nd:'')}${num('مهام اليوم',tt,'tasks','today',late?'متأخرة: '+late:'')}</div>`;
const sums='<div class="dsums">'+sum('d-s4','التحصيل',['المتبقي',money(f.rem),'fin','',f.rem>0],[['الأتعاب المتفق عليها',money(f.fees),'fin'],['المحصّل',money(f.rev),'fin'],['مصروفات المكتب',money(f.ex),'fin']])+'</div>';
const by=TL().map(t=>[t,S.cases.filter(k=>k.type==t).length]).filter(x=>x[1]),mx=Math.max(1,...by.map(x=>x[1]));
const mr=Math.max(1,f.rev,f.ex+f.cx);
return head('لوحة <span>التحكم</span>')+`<div class="card"><h3>إجراءات سريعة</h3><div class="bar"><button class="btn" onclick="openForm('clients')">+ عميل جديد</button><button class="btn" onclick="openForm('cases')">+ قضية جديدة</button><button class="btn" onclick="openForm('sessions')">+ جلسة جديدة</button><button class="btn" onclick="openForm('tasks')">+ مهمة</button><button class="btn gd" onclick="openForm('pays')">+ تحصيل</button><button class="btn o" onclick="kbRoll()">🖨 رول الجلسات</button></div></div>
${colCard('d-al',alertCard())}${colCard('d-adm',admAlertCard())}
${colCard('d-ses',`<div class="card"><h3>جلسات اليوم والقادمة</h3>${tbl(['التاريخ','القضية','المطلوب'],[...ts,...up].slice(0,6).map(s=>`<tr class="k ${s.date==today?'kd-t':s.date==d(1)?'kd-n':'kd-o'}" onclick="go('case:${s.caseId}')"><td>${esc(s.date)}</td><td>${esc(cs(s.caseId))}</td><td>${esc(s.req)}</td></tr>`))}</div>`)}
${colCard('d-dl',dlDashCard())}${cards}


${colCard('d-jdg',jdgCard())}${instDashCard()}${docDashCard()}${sums}
<div class="two">${colCard('d-type',`<div class="card"><h3>القضايا حسب النوع</h3><div class="bars">${by.map(([t,n])=>`<div><i style="height:${n/mx*110}px"></i>${n}<br>${t.split(' ')[0]}</div>`).join('')}</div></div>`)}
${colCard('d-fin',`<div class="card"><h3>الإيرادات والمصروفات</h3><div class="bars">${[['إيرادات',f.rev],['مصروفات المكتب',f.ex],['نيابة عن العملاء',f.cx]].map(([l,v])=>`<div><i style="height:${v/mr*110}px"></i>${money(v)}<br>${l}</div>`).join('')}</div></div>`)}</div>
<div class="two">${colCard('d-due',dueCard())}</div>`},
clients(){const r=clSorted().filter(m);return head('العملاء','clients',search())+tbl(['الاسم','الهاتف','الرقم القومي','القضايا',''],r.map(c=>`<tr class="k" onclick="go('client:${c.id}')"><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc(c.nid)}</td><td>${S.cases.filter(k=>k.client==c.id).length}</td><td onclick="event.stopPropagation()"><button class="btn o s" onclick="openForm('clients',S.clients.find(x=>x.id=='${c.id}'))">تعديل</button> <button class="btn r s" onclick="del('clients','${c.id}')">حذف</button></td></tr>`))},
client(id){const c=S.clients.find(x=>x.id==id);if(!c)return P.clients();const ks=S.cases.filter(k=>k.client==id),ids=ks.map(k=>k.id),fees=ks.reduce((a,k)=>a+ +k.fee,0),pd=ids.reduce((a,i)=>a+paid(i),0);
return head('ملف العميل: '+esc(c.name),'',`<button class="btn o" onclick="kbClientStatement('${id}')">🖨 كشف حساب الموكل</button>`)+`<div class="card"><p>📞 ${esc(c.phone)} ${esc(c.phone2)} · 🆔 ${esc(c.nid)||'—'} · 📍 ${esc(c.addr)} · ✉ ${esc(c.email)||'—'}</p><p>تاريخ التسجيل: ${esc(c.reg)} · ${esc(c.notes)}</p></div>
<div class="grid"><div class="stat"><small>الأتعاب</small><b>${money(fees)}</b></div><div class="stat"><small>المحصّل</small><b>${money(pd)}</b></div><div class="stat bad"><small>المتبقي</small><b>${money(fees-pd)}</b></div></div>
<div class="card"><h3>القضايا</h3>${tbl(['القضية','النوع','الحالة'],ks.map(k=>`<tr class="k" onclick="go('case:${k.id}')"><td>${esc(cs(k.id))}</td><td>${esc(k.type)}</td><td>${badge(k.status)}</td></tr>`))}</div>
<div class="card"><h3>الجلسات</h3>${tbl(['التاريخ','القضية','النتيجة'],S.sessions.filter(s=>ids.includes(s.caseId)).map(s=>`<tr><td>${esc(s.date)}</td><td>${esc(cs(s.caseId))}</td><td>${esc(s.result||'قادمة')}</td></tr>`))}</div>
<div class="card"><h3>المهام</h3>${tbl(['المهمة','الاستحقاق','الحالة'],S.tasks.filter(t=>t.client==id).map(t=>`<tr><td>${esc(t.title)}</td><td>${esc(t.due)}</td><td>${badge(t.status)}</td></tr>`))}</div>
${docCard('clients',id)}${instClientCard(id)}<div class="card"><h3>كشف الحساب</h3>${tbl(['التاريخ','البيان','المبلغ'],S.pays.filter(p=>ids.includes(p.caseId)).map(p=>`<tr><td>${esc(p.date)}</td><td>دفعة – ${esc(cs(p.caseId))}</td><td>${money(p.amt)}</td></tr>`))}</div>
<div class="note">المستندات: الأرشيف الإلكتروني يحتاج تخزينًا سحابيًا، وهو مخطَّط للمرحلة الرابعة.</div>`},
cases(){const ended=flt=='منتهية',isEnd=k=>k.status=='منتهية',hit=k=>m(k)||qi(cl(k.client));
const nm={},ld={};S.sessions.forEach(x=>{if(!x.done&&x.date>=today&&liveSes(x)&&(!nm[x.caseId]||x.date<nm[x.caseId]))nm[x.caseId]=x.date;if(!ld[x.caseId]||x.date>ld[x.caseId])ld[x.caseId]=x.date});
const tie=(a,b)=>String(a.court||'').localeCompare(String(b.court||''),'ar')||String(a.circuit||'').localeCompare(String(b.circuit||''),'ar')||((parseInt(a.no,10)||0)-(parseInt(b.no,10)||0))||String(a.year||'').localeCompare(String(b.year||''));
const lastKey=k=>ld[k.id]||k.reg||'';
const cmp=(a,b)=>{const na=nm[a.id],nb=nm[b.id];if(na&&nb)return na<nb?-1:na>nb?1:tie(a,b);if(na)return -1;if(nb)return 1;const la=lastKey(a),lb=lastKey(b);return la<lb?1:la>lb?-1:tie(a,b)};
const r=S.cases.filter(k=>hit(k)&&(ended?isEnd(k):(!isEnd(k)&&(!flt||k.status==flt||k.type==flt)))).sort(cmp);
const nA=S.cases.filter(k=>!isEnd(k)).length,nE=S.cases.filter(isEnd).length,hid=q&&!ended?S.cases.filter(k=>isEnd(k)&&hit(k)).length:0;
const rel=ds=>{const n=dayDiff(ds);return n==0?'<span class="badge x">اليوم</span>':n==1?'<span class="badge w">غدًا</span>':n<=7?`<span class="badge w">بعد ${n} أيام</span>`:`<span class="badge">بعد ${n} يوم</span>`};
const sel=ended?'':`<select onchange="flt=this.value;render()"><option value="">كل القضايا قيد النظر</option>${ST.filter(x=>x!='منتهية').map(x=>`<option ${flt==x?'selected':''}>${x}</option>`).join('')}</select>`;
return head('القضايا','cases',search()+sel)+`<div class="tabs"><button class="tab ${ended?'':'on'}" onclick="flt='';render()">قيد النظر (متداولة · مؤجلة · محجوزة · عرض)<span class="cnt">${nA}</span></button><button class="tab ${ended?'on':''}" onclick="flt='منتهية';render()">منتهية<span class="cnt">${nE}</span></button></div><p style="color:var(--mu);margin:0 0 10px;font-size:14px">${ended?'القضايا المنتهية، الأحدث نشاطًا أولًا.':'مرتبة بحسب أقرب جلسة قادمة؛ ثم القضايا بلا جلسة قادمة بحسب آخر نشاط.'}</p>${hid?`<div class="note">يوجد ${hid} قضية منتهية مطابقة للبحث، اضغط «منتهية» لعرضها.</div>`:''}`+tbl(['الرقم','العميل','النوع','المحكمة','الحالة','الجلسة القادمة','آخر إجراء',''],r.map(k=>`<tr class="k" onclick="go('case:${k.id}')"><td>${esc(k.no)}/${esc(k.year)}${k.degree&&k.degree!='أول درجة'?'<br><span class="badge w">'+esc(k.degree)+'</span>':''}</td><td>${esc(cl(k.client))}</td><td>${esc(k.type)}</td><td>${esc(k.court)}</td><td>${badge(k.status)}</td><td>${nm[k.id]?esc(nm[k.id])+'<br>'+rel(nm[k.id]):'—'}</td><td>${esc(k.last)}</td><td onclick="event.stopPropagation()"><button class="btn o s" onclick="openForm('cases',S.cases.find(x=>x.id=='${k.id}'))">تعديل</button> <button class="btn r s" onclick="delCase('${k.id}')">حذف</button></td></tr>`))},
case(id){const k=S.cases.find(x=>x.id==id);if(!k)return P.cases();const ss=S.sessions.filter(s=>s.caseId==id).sort((a,b)=>a.date>b.date?1:-1);
return head('قضية '+k.no+'/'+k.year,'',`<button class="btn o" onclick="kbStatement('${id}')">🖨 بيان القضية</button><button class="btn" onclick="openForm('cases',S.cases.find(x=>x.id=='${id}'))">تعديل</button><button class="btn gd" onclick="addAct('${id}')">+ إجراء</button><button class="btn" onclick="caseTask('${id}')">+ مهمة <span class="cnt">${S.tasks.filter(t=>t.caseId==id&&t.status!='منجزة').length}</span></button>`)+`<div class="card"><div class="ttl">${esc(k.subject)} ${badge(k.status)}</div><div class="kv"><div><span>العميل</span><b><a href="#" onclick="go('client:${k.client}');return false">${esc(cl(k.client))}</a></b></div><div><span>صفة الموكل</span><b>${esc(k.role)||'—'}</b></div><div><span>الخصم</span><b>${esc(k.opp)||'—'}</b></div><div><span>المحكمة</span><b>${esc(k.court)||'—'}</b></div><div><span>الدائرة</span><b>${esc(k.circuit)||'—'}</b></div><div><span>النوع</span><b>${esc(k.type)}</b></div><div class="clk" role="button" tabindex="0" onclick="expList('${id}')" onkeydown="if(event.key=='Enter'||event.key==' '){event.preventDefault();expList('${id}')}"><span>المصروفات</span><b>إجمالي المصروفات: ${money(S.exps.filter(x=>x.caseId==id).reduce((a,x)=>a+ +x.amt,0))}</b>${(()=>{const r=S.exps.filter(x=>x.caseId==id).reduce((a,x)=>a+expRem(x),0);return r>0?'<small style="color:var(--red);display:block">مطلوب سداده من العميل: '+mt(r)+'</small>':''})()}<i>اضغط لعرض التفاصيل ›</i></div><div><span>تاريخ القيد</span><b>${esc(k.reg)||'—'}</b></div><div><span>الأتعاب المتفق عليها</span><b>${money(k.fee)}</b></div><div class="clk" role="button" tabindex="0" onclick="payList('${id}')" onkeydown="if(event.key=='Enter'||event.key==' '){event.preventDefault();payList('${id}')}"><span>المحصّل</span><b>${money(paid(id))}</b><i>اضغط لعرض الدفعات ›</i></div><div><span>المتبقي</span><b>${money(k.fee-paid(id))}</b></div><div><span>آخر إجراء</span><b>${esc(k.last)||'—'}</b></div></div>${k.notes?`<p><b>ملاحظات قانونية:</b> ${esc(k.notes)}</p>`:''}</div>
${(()=>{const sesC=`<div class="card"><h3>الجلسات <button class="btn s" onclick="openForm('sessions',{id:uid(),caseId:'${id}',date:today,done:false},0)">+</button></h3>${tbl(['التاريخ','المطلوب','النتيجة / ملاحظات',''],ss.map(s=>`<tr><td>${esc(s.date)}</td><td>${esc(s.req)}</td><td>${esc(s.result||'')}${s.notes?`<br><small style="color:var(--mu)">${esc(s.notes)}</small>`:''}</td><td><div class="act">${s.done?'':`<button class="btn s" onclick="result('${s.id}')">تسجيل النتيجة</button>`}<button class="btn o s" onclick="editSess('${s.id}')">تعديل</button></div></td></tr>`))}</div>`;const tlC=`<div class="card"><h3>السجل الزمني <label class="tg"><input type="checkbox" ${tlFin?'checked':''} onchange="tlFin=this.checked;render()"> إظهار التحصيلات والمصروفات</label></h3><div class="tl">${tlItems(k).map(x=>`<div class="${x.f?'fin':''}"><small>${esc(x.t)}</small><br>${esc(x.x)}</div>`).join('')}</div></div>`;return colCard('c-ses',sesC)+colCard('c-tsk',taskLogCard(k))+colCard('c-lvl',lvlCard(k))+colCard('dl',dlCard(k))+colCard('inst',instCard(k))+colCard('doc',docCard('cases',k.id))+colCard('tl',tlC)})()}`},
sessions(){const A=S.sessions,hs=s=>m(s)||qi(cs(s.caseId))||qi(cl((S.cases.find(x=>x.id==s.caseId)||{}).client));
const T={tom:A.filter(s=>!s.done&&s.date==d(1)&&liveSes(s)),week:A.filter(s=>!s.done&&s.date>=today&&s.date<=d(+CFG.ses.weekDays||6)&&liveSes(s)),nod:nodL(),all:A};
const L=[['tom','جلسات الغد'],['week','جلسات الأسبوع'],['nod','بدون ملاحظات أو قرارات'],['all','كل الجلسات']];
const HT={tom:'جلسات موعدها غدًا فقط: راجع التحضير وأرسل تذكير واتساب للعميل.',week:'الجلسات المجدولة من اليوم حتى '+fmtD(d(+CFG.ses.weekDays||6))+'.',nod:'جلسات حلّ موعدها ولم يُسجَّل قرارها، للقضايا غير المنتهية فقط. تبقى هنا حتى بعد تسجيل قرار أو إدخال جلسة جديدة، ولا تُزال إلا بزر «✓ تأكيد إرسال التذكير».',all:'كل الجلسات المسجلة، الأحدث أولًا.'};
const r=T[sTab].filter(hs).sort((a,b)=>sTab=='all'?(a.date<b.date?1:-1):(a.date>b.date?1:-1));
return head('الجلسات','sessions',search()+'<button class="btn o" onclick="kbRoll()">🖨 رول الجلسات</button>')+`<div class="tabs">${L.map(([k,l])=>`<button class="tab ${sTab==k?'on':''}" onclick="sTab='${k}';render()">${l}<span class="cnt">${T[k].length}</span></button>`).join('')}</div><p style="color:var(--mu);margin:0 0 10px;font-size:14px">${HT[sTab]}</p>`+tbl(['التاريخ','القضية','العميل','المطلوب','الحالة',''],r.map(s=>{const k=S.cases.find(x=>x.id==s.caseId)||{};return `<tr><td${sTab=='nod'&&!s.done&&s.date<today?' style="color:var(--red);font-weight:700"':''}>${esc(s.date)}</td><td class="k" onclick="go('case:${s.caseId}')">${esc(cs(s.caseId))}</td><td>${esc(cl(k.client))}</td><td>${esc(s.req)}</td><td>${sesStat(s)}</td><td><div class="act">${s.done?'':`<button class="btn s" onclick="result('${s.id}')">${sTab=='nod'?'تسجيل القرار / التأجيل':'النتيجة'}</button> `}<button class="btn o s" onclick="openForm('sessions',S.sessions.find(x=>x.id=='${s.id}'))">تعديل</button> ${sTab=='nod'&&!s.done?postBtn(s):waBtn(s)}${undoPost(s)} <button class="btn r s" onclick="del('sessions','${s.id}')">×</button></div></td></tr>`}))},
tasks(){const op=t=>t.status!='منجزة',H=d(+CFG.ses.dueDays||0);
const F={'':()=>true,due:t=>op(t)&&t.due<=H,today:t=>op(t)&&t.due==today,late:t=>op(t)&&t.due<today,done:t=>!op(t)};
const L=[['','الكل'],['due','المستحقة'],['today','اليوم'],['late','المتأخرة'],['done','المنجزة']],cf=F[flt]?flt:'',f=F[cf];
const CT=[['','كل المهام'],['مكتبية','🖋 مهام مكتبية'],['إدارية','🚶 مهام إدارية']],tc=CT.some(x=>x[0]==tcf)?tcf:'',adm=tc=='إدارية';
const base=S.tasks.filter(t=>!tc||tcat(t)==tc);
const r=base.filter(t=>(m(t)||qi(cl(t.client))||qi(cs(t.caseId))||qi(admNo(t)))&&f(t)).sort((a,b)=>a.due>b.due?1:a.due<b.due?-1:(+a.seq||0)-(+b.seq||0));
const dc=t=>`<td style="${op(t)&&t.due<today?'color:var(--red);font-weight:700':''}">${esc(t.due)}${op(t)?'<br>'+dueBadge(t):''}${(t.hist||[]).length?`<br><small style="color:var(--mu)">أُجّلت ${t.hist.length} مرة</small>`:''}</td>`;
const ac=t=>`<td><div class="act">${op(t)?`<button class="btn s" onclick="doneT('${t.id}')">${isAdm(t)?'تم التنفيذ':'إنجاز'}</button><button class="btn o s" onclick="postponeT('${t.id}')">تأجيل</button>`:''}${taskBtn(t)}<button class="btn o s" onclick="openForm('tasks',S.tasks.find(x=>x.id=='${t.id}'))">تعديل</button><button class="btn r s" onclick="del('tasks','${t.id}')">×</button></div></td>`;
return head('المهام','',search()+`<button class="btn" onclick="openForm('tasks',newTask('مكتبية'))">+ مهمة مكتبية</button><button class="btn gd" onclick="openForm('tasks',newTask('إدارية'))">+ مهمة إدارية</button>`)
+`<div class="tabs">${CT.map(([k,l])=>`<button class="tab ${tc==k?'on':''}" onclick="tcf='${k}';render()">${l}<span class="cnt">${S.tasks.filter(t=>!k||tcat(t)==k).length}</span></button>`).join('')}</div>`
+`<div class="tabs">${L.map(([k,l])=>`<button class="tab ${cf==k?'on':''}" onclick="flt='${k}';render()">${l}<span class="cnt">${base.filter(F[k]).length}</span></button>`).join('')}</div>`
+(adm?tbl(['م','الإجراء','القضية','الموكل / الخصم','المحكمة / الدائرة','الاستحقاق','الحالة',''],r.map(t=>{const i=admInfo(t);return `<tr><td>${admNo(t)}</td><td>${esc(t.title)}</td><td class="k" onclick="go('case:${t.caseId}')">${esc(i.no)||'—'}</td><td>${esc(i.cl)}<br><small>${esc(i.opp)}</small></td><td>${esc(i.court)||'—'}</td>${dc(t)}<td>${badge(t.status)}</td>${ac(t)}</tr>`}))
:tbl(['المهمة','النوع','العميل','الاستحقاق','الأولوية','الحالة',''],r.map(t=>`<tr><td>${isAdm(t)?`<b>${admNo(t)}</b> `:''}${esc(t.title)}${t.caseId?`<br><small style="color:var(--mu)">${esc(cs(t.caseId))}</small>`:''}</td><td>${catTag(t)}</td><td>${esc(cl(t.client))}</td>${dc(t)}<td>${badge(t.pri)}</td><td>${badge(t.status)}</td>${ac(t)}</tr>`)))},
fin(){const f=fin();return head('الحسابات','',`<button class="btn" onclick="openForm('pays')">+ تحصيل</button><button class="btn gd" onclick="openForm('exps')">+ مصروف</button>`)+`<div class="grid"><div class="stat"><small>إجمالي الأتعاب</small><b>${money(f.fees)}</b></div><div class="stat"><small>الإيرادات (أتعاب محصّلة)</small><b>${money(f.rev)}</b></div><div class="stat bad"><small>المتبقي</small><b>${money(f.rem)}</b></div><div class="stat"><small>مصروفات المكتب</small><b>${money(f.ex)}</b></div><div class="stat"><small>مدفوع نيابة عن العملاء (ليس أتعابًا)</small><b>${money(f.cx)}</b></div></div>
<div class="card"><h3>التحصيلات</h3>${tbl(['التاريخ','رقم الإيصال','القضية','المبلغ','الطريقة',''],[...S.pays].reverse().map(p=>`<tr><td>${esc(p.date)}</td><td>${esc(p.rno||'—')}</td><td>${esc(cs(p.caseId))}</td><td>${money(p.amt)}</td><td>${esc(p.method)}</td><td><button class="btn o s" onclick="openForm('pays',S.pays.find(x=>x.id=='${p.id}'))">تعديل</button> <button class="btn o s" onclick="receipt('${p.id}')">إيصال</button> <button class="btn r s" onclick="del('pays','${p.id}')">×</button></td></tr>`))}</div>
<div class="card"><h3>المصروفات</h3>${tbl(['التاريخ','البيان','النوع','المبلغ',''],[...S.exps].reverse().map(x=>`<tr><td>${esc(x.date)}</td><td>${x.cat?'<b>'+esc(x.cat)+'</b> – ':''}${esc(x.notes)} ${x.caseId?'– '+esc(cs(x.caseId)):''}</td><td>${badge(x.kind)}</td><td>${money(x.amt)}</td><td><button class="btn o s" onclick="openForm('exps',S.exps.find(y=>y.id=='${x.id}'))">تعديل</button> <button class="btn r s" onclick="del('exps','${x.id}')">×</button></td></tr>`))}</div>`},
calendar(){const y=calM.getFullYear(),mo=calM.getMonth(),n=new Date(y,mo+1,0).getDate(),st=(calM.getDay()+1)%7;let c=['سبت','أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة'].map(x=>`<div class="h">${x}</div>`).join('')+'<div style="border:0;background:none"></div>'.repeat(st);
for(let i=1;i<=n;i++){const ds=`${y}-${String(mo+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;c+=`<div class="${ds==today?'t':''}"><b>${i}</b>${S.sessions.filter(s=>s.date==ds).map(s=>`<span class="ev" onclick="go('case:${s.caseId}')">⚖ ${esc(cs(s.caseId).split(' – ')[0])}</span>`).join('')}${S.tasks.filter(t=>t.due==ds&&t.status!='منجزة').map(t=>`<span class="ev tk" onclick="go('tasks')">${isAdm(t)?'🚶':'✔'} ${esc(t.title)}</span>`).join('')}${dlOn(ds).map(x=>`<span class="ev dl" onclick="go('case:${x.k.id}')">⏰ ${esc(x.type)}</span>`).join('')}${instOn(ds).map(x=>`<span class="ev dl" onclick="go('case:${x.k.id}')">₤ قسط ${esc(mt(x.amt))}</span>`).join('')}</div>`}
return head('الأجندة القانونية','',`<button class="btn o" onclick="calM.setMonth(calM.getMonth()+1);render()">‹ التالي</button><b>${calM.toLocaleDateString('ar-EG',{month:'long',year:'numeric'})}</b><button class="btn o" onclick="calM.setMonth(calM.getMonth()-1);render()">السابق ›</button>`)+`<div class="cal">${c}</div><p style="color:var(--mu)">الأخضر: جلسات · الذهبي: مهام. اضغط على الموعد لفتح الملف.</p>`},
reports(){const f=fin();return head('التقارير','')+`<div class="note">التقارير معروضة على الشاشة. تصدير PDF وExcel يحتاج تطبيقًا مستضافًا مستقلًا (المرحلة الرابعة).</div><div class="two"><div class="card"><h3>القضايا حسب النوع</h3>${tbl(['النوع','العدد'],TL().map(t=>[t,S.cases.filter(k=>k.type==t).length]).filter(x=>x[1]).map(([t,n])=>`<tr><td>${t}</td><td>${n}</td></tr>`))}</div>
<div class="card"><h3>القضايا حسب الحالة</h3>${tbl(['الحالة','العدد'],ST.map(s=>`<tr><td>${s}</td><td>${S.cases.filter(k=>k.status==s).length}</td></tr>`))}</div></div>
<div class="card"><h3>الأتعاب المستحقة حسب القضية</h3>${tbl(['القضية','العميل','الأتعاب','المحصّل','المتبقي'],S.cases.map(k=>`<tr><td>${esc(cs(k.id))}</td><td>${esc(cl(k.client))}</td><td>${money(k.fee)}</td><td>${money(paid(k.id))}</td><td>${money(k.fee-paid(k.id))}</td></tr>`))}</div>
<div class="card"><h3>ملخص مالي</h3><p>الإيرادات: ${money(f.rev)} · مصروفات المكتب: ${money(f.ex)} · صافي: <b>${money(f.rev-f.ex)}</b></p></div>`},
settings(){return settingsPage()}
};
// ---- actions
function addAct(id){const m=modal(`<h3>إضافة إجراء للسجل</h3><input id="ax" placeholder="الإجراء"><div class="bar" style="margin-top:12px"><button class="btn" id="ok">حفظ</button></div>`);m.querySelector('#ok').onclick=()=>{const v=m.querySelector('#ax').value.trim();if(!v)return;const k=S.cases.find(x=>x.id==id);k.timeline.push({t:today,x:v});k.last=v;save();m.remove();render()}}
function result(id){const s=S.sessions.find(x=>x.id==id);const m=modal(`<h3>تسجيل نتيجة الجلسة</h3><label>ما تم في الجلسة / القرار</label><textarea id="r1" rows="2"></textarea><label>القرار</label><select id="r2"><option>تأجيل</option><option>حجز للحكم</option><option>صدور حكم</option><option>قرار آخر</option></select><label>تاريخ الجلسة التالية</label><input type="date" id="r3"><label>المطلوب قبل الجلسة القادمة</label><input id="r4"><div class="bar" style="margin-top:12px"><button class="btn" id="ok">حفظ</button></div>`);
m.querySelector('#ok').onclick=async()=>{const dec=m.querySelector('#r2').value,nx=m.querySelector('#r3').value,txt=m.querySelector('#r1').value,k=S.cases.find(x=>x.id==s.caseId);
s.done=true;s.result=dec+(txt?' – '+txt:'');s.next=nx;s.dec=dec;s.txt=txt;s.todo=m.querySelector('#r4').value;k.timeline.push({t:s.date,x:`جلسة: ${s.result}${nx?' (التالية '+nx+')':''}`});k.last=dec;
k.status=dec=='حجز للحكم'?'محجوزة للحكم':dec=='صدور حكم'?'منتهية':dec=='قرار آخر'?k.status:'مؤجلة';
if(nx)S.sessions.push({id:uid(),caseId:s.caseId,date:nx,req:m.querySelector('#r4').value,docs:'',notes:'',done:false});save();m.remove();render();const ask=()=>resAsk(s.id);if(dec=='صدور حكم'&&await kbC('صدر حكم في القضية. هل تريد حساب ميعاد الطعن عليه الآن؟')){const f=dlForm(s.caseId,null,s.date);if(f){new MutationObserver((_,o)=>{if(!f.isConnected){o.disconnect();ask()}}).observe(document.body,{childList:true});return}}ask()}}
/* تنبيه إبلاغ العميل بعد تسجيل النتيجة + أحكام لم يُحسب ميعاد طعنها */
function resAsk(id){const s=S.sessions.find(x=>x.id==id);if(!s||!S.cases.some(x=>x.id==s.caseId))return;const adj=s.dec=='تأجيل';
kbAsk(adj?'تم تسجيل التأجيل. تبلّغ العميل؟':'تم تسجيل القرار. تبلّغ العميل؟','إبلاغ',()=>waOpen(id,adj?'تأجيل':'قرار'))}
const jdgList=()=>S.sessions.filter(s=>{if(!s.done||s.dec!='صدور حكم'||s.noAppeal)return false;const k=S.cases.find(x=>x.id==s.caseId);return !!k&&!(k.dl||[]).some(x=>x.start>=s.date)}).sort(byDate);
function jdgCard(){const a=jdgList();if(!a.length)return '';return `<div class="card al"><h3>⚖ أحكام لم يُحسب ميعاد طعنها <span class="cnt">${a.length}</span></h3>${tbl(['تاريخ الحكم','القضية / الموكل',''],a.map(s=>`<tr><td>${esc(s.date)}</td><td class="k" onclick="go('case:${s.caseId}')">${esc(cs(s.caseId))}<br><small style="color:var(--mu)">${esc(cl(S.cases.find(x=>x.id==s.caseId).client))}</small></td><td><button class="btn s" onclick="dlForm('${s.caseId}',null,'${s.date}')">حساب الميعاد</button> <button class="btn o s" onclick="noAppeal('${s.id}')">لا يوجد طعن</button></td></tr>`))}</div>`}
async function noAppeal(id){const s=S.sessions.find(x=>x.id==id);if(!s||!await kbC('تأكيد: لا يوجد طعن على هذا الحكم؟ سيختفي من التنبيه.'))return;s.noAppeal=today;save();render()}
function editSess(id){const s=S.sessions.find(x=>x.id==id);if(!s)return;const DEC=['تأجيل','حجز للحكم','صدور حكم','قرار آخر'];
const m=modal(`<h3>تعديل الجلسة – ${esc(cs(s.caseId))}</h3><div class="ffg"><div class="fld"><label>تاريخ الجلسة *</label><input type="date" id="es1" value="${esc(s.date)}"></div><div class="fld"><label>المطلوب في الجلسة</label><input id="es2" value="${esc(s.req||'')}"></div><div class="fld w2"><label>المستندات المطلوب تحضيرها</label><input id="es3" value="${esc(s.docs||'')}"></div><div class="fld w2"><label>ملاحظات</label><textarea id="es4" rows="3">${esc(s.notes||'')}</textarea></div>${s.done?`<div class="fld"><label>القرار</label><select id="es5">${s.dec?'':'<option value="">— بدون تغيير —</option>'}${DEC.map(x=>`<option ${s.dec==x?'selected':''}>${x}</option>`).join('')}</select></div><div class="fld w2"><label>ما تم في الجلسة / تفاصيل القرار</label><textarea id="es6" rows="2">${esc(s.txt||'')}</textarea></div><div class="fld w2"><label>المطلوب قبل الجلسة القادمة</label><input id="es7" value="${esc(s.todo||'')}"></div><p class="w2" style="grid-column:1/-1;margin:0;font-size:12.5px;color:var(--mu)">تعديل القرار هنا تصحيح للسجل فقط ولا يغيّر حالة القضية أو ينشئ جلسة جديدة.</p>`:''}<div class="bar fbar"><button class="btn" id="esok">حفظ التعديل</button><button class="btn o" id="esx">إلغاء</button></div></div>`);
m.firstChild.style.maxWidth='640px';m.querySelector('#esx').onclick=()=>m.remove();
m.querySelector('#esok').onclick=()=>{const g=i=>(m.querySelector(i)||{}).value,nd=g('#es1');if(!nd){alert('تاريخ الجلسة مطلوب.');return}
const old=s.date,k=S.cases.find(x=>x.id==s.caseId);
s.date=nd;s.req=(g('#es2')||'').trim();s.docs=(g('#es3')||'').trim();s.notes=(g('#es4')||'').trim();
if(s.done){const dec=g('#es5');s.txt=(g('#es6')||'').trim();s.todo=(g('#es7')||'').trim();if(dec){s.dec=dec;s.result=dec+(s.txt?' – '+s.txt:'')}}
if(old!==nd&&k)k.timeline.push({t:today,x:`تعديل موعد الجلسة من ${old} إلى ${nd}`});
save();m.remove();render()}}
async function delCase(id){if(!await kbC('سيُحذف ملف القضية مع جلساتها وتحصيلاتها ومصروفاتها المرتبطة. هل تريد المتابعة؟'))return;S.cases.forEach(k=>{if(k.parent==id)k.parent=''});S.cases=S.cases.filter(k=>k.id!=id);['sessions','pays','exps'].forEach(a=>S[a]=S[a].filter(x=>x.caseId!=id));S.tasks.forEach(t=>{if(t.caseId==id)t.caseId=''});save();render()}
function doneT(id){const t=S.tasks.find(x=>x.id==id);if(!t)return;t.status='منجزة';t.doneAt=today;const k=S.cases.find(x=>x.id==t.caseId);if(k&&isAdm(t)){k.timeline=k.timeline||[];k.timeline.push({t:today,x:'تم تنفيذ عمل إداري: '+t.title})}save();render();taskAsk(t,'done')}
/* ===== إبلاغ العميل بالمهام ===== */
(()=>{const s=document.createElement('style');s.textContent='#kbAsk{position:fixed;inset-inline:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:1100;display:flex;justify-content:center;pointer-events:none}#kbAsk>div{pointer-events:auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--pb);color:#fff;padding:10px 14px;border-radius:14px;box-shadow:0 10px 30px #0f172a44;font-size:14px;max-width:460px;animation:pop .2s ease}#kbAsk .btn{background:#fff;color:#0B3B2E;border-color:#fff}#kbAsk .btn.o{background:transparent;color:#fff;border-color:#ffffff88}';document.head.appendChild(s)})();
let askT=null;
function kbAsk(txt,yes,fn){const o=document.getElementById('kbAsk');if(o)o.remove();clearTimeout(askT);
const w=document.createElement('div');w.id='kbAsk';w.innerHTML='<div><span>'+esc(txt)+'</span><button class="btn s" id="kaY">'+esc(yes)+'</button><button class="btn o s" id="kaN">لاحقًا</button></div>';document.body.appendChild(w);
const end=()=>{clearTimeout(askT);w.remove()};
w.querySelector('#kaN').onclick=end;w.querySelector('#kaY').onclick=()=>{end();fn()};askT=setTimeout(end,14000)}
function taskAsk(t,mode){if(!t||!t.caseId||!mode)return;if(!S.cases.find(x=>x.id==t.caseId))return;
const nm='«'+(String(t.title||'').length>32?String(t.title).slice(0,32)+'…':(t.title||'المهمة'))+'»';
kbAsk(mode=='done'?'تم إنجاز '+nm+'. تبلّغ العميل؟':mode=='post'?'تم تأجيل '+nm+'. تبلّغ العميل؟':'تم حفظ '+nm+'. تبلّغ العميل بموعدها؟','إبلاغ',()=>taskNotify(t.id,mode))}
const taskKey=t=>(t.status||'')+'|'+(t.due||'')+'|'+((t.hist||[]).length);
const taskChanged=t=>!!(t.ntf&&t.ntf.k!=taskKey(t));
function taskBtn(t){if(!t.caseId)return '';return '<button class="btn o s" onclick="taskNotify(\''+t.id+'\')">إبلاغ العميل'+(taskChanged(t)?' <span style="color:var(--red)" title="تغيّرت المهمة منذ آخر إبلاغ">●</span>':'')+'</button>'}
function taskNotify(id,mode){const t=S.tasks.find(x=>x.id==id);if(!t)return;const k=S.cases.find(x=>x.id==t.caseId);if(!k){alert('اربط المهمة بقضية أولًا.');return}
const c=S.clients.find(x=>x.id==k.client)||{},h=t.hist||[],lh=h[h.length-1];
if(!mode)mode=t.status=='منجزة'?'done':(lh&&(t.ntf?h.length>(t.ntf.h||0):lh.at==today)?'post':'new');
const sig=(CFG.office&&CFG.office.full)||'',ref=(k.no||'')+'/'+(k.year||'')+(k.subject?' ('+k.subject+')':'');
const dd=x=>(x==today?'اليوم – ':x==d(1)?'غدًا – ':'')+fmtD(x);
let body;
if(mode=='done')body='نفيدكم بأنه تم إنجاز «'+t.title+'» في القضية رقم '+ref+(t.doneAt?' بتاريخ '+fmtD(t.doneAt):'')+'.';
else if(mode=='post'&&lh)body='نفيدكم بأنه تم تأجيل «'+t.title+'» في القضية رقم '+ref+' من '+fmtD(lh.from)+' إلى '+fmtD(lh.to)+(lh.why?'، والسبب: '+lh.why:'')+'.';
else body='نحيطكم علمًا بأن موعد «'+t.title+'» في القضية رقم '+ref+' هو '+dd(t.due)+'.';
const txt='السيد/ '+(c.name||'')+'\nتحية طيبة،\n'+body+'\nمع التحية،\n'+sig;
const ph=[c.phone,c.phone2].filter(Boolean);
const m=modal('<h3>إبلاغ العميل</h3><div style="border:1px solid var(--bd);border-right:3px solid var(--gold);border-radius:10px;padding:9px 12px;margin:0 0 10px;background:var(--bg2)"><b>'+esc(t.title)+'</b><br><small style="color:var(--mu)">'+[t.cat,t.type].filter(Boolean).map(esc).join(' · ')+(t.cat||t.type?' · ':'')+'الاستحقاق: '+esc(t.due||'—')+' · الحالة: '+esc(t.status||'—')+'</small><br><small style="color:var(--mu)">القضية: '+esc(cs(t.caseId))+'</small></div><p style="margin:0 0 8px;color:var(--mu)">'+esc(c.name||'—')+(ph.length==1?' · <span dir="ltr">'+esc(ph[0])+'</span>':'')+'</p>'+(ph.length>1?'<select id="np">'+ph.map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('')+'</select>':'')+(ph.length?'':'<div class="note">لا يوجد رقم هاتف مسجّل لهذا العميل.</div>')+'<textarea id="nt" rows="7" style="margin-top:8px">'+esc(txt)+'</textarea><div class="bar" style="margin-top:12px">'+(ph.length?'<a class="btn" id="ngo" target="_blank" rel="noopener noreferrer" href="#">فتح واتساب</a>':'<button class="btn" id="ncp">نسخ الرسالة</button>')+'<button class="btn o" id="nx">إلغاء</button></div>');
const g=s=>m.querySelector(s),sel=g('#np'),ta=g('#nt'),gb=g('#ngo'),cp=g('#ncp');let logged=false;
g('#nx').onclick=()=>m.remove();
const mark=()=>{if(logged)return;logged=true;t.ntf={at:today,k:taskKey(t),h:(t.hist||[]).length};S.msgs.push({sid:uid(),caseId:k.id,type:'إبلاغ مهمة',at:today});save();render()};
if(gb){const upd=()=>{gb.href='https://wa.me/'+intl(sel?sel.value:ph[0])+'?text='+encodeURIComponent(ta.value)};upd();ta.oninput=upd;if(sel)sel.onchange=upd;gb.onclick=()=>{upd();mark();setTimeout(()=>m.remove(),300)}}
if(cp)cp.onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){try{ta.select();ok=document.execCommand('copy')}catch(e2){}}if(ok){mark();cp.textContent='تم النسخ ✓'}else cp.textContent='تعذّر النسخ، انسخ النص يدويًا'}}
const fmtD=x=>new Date(x+'T00:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const intl=p=>{p=String(p||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');if(p.startsWith('00'))p=p.slice(2);else if(p.startsWith('0'))p=(CFG.wa.cc||'20')+p.slice(1);return p};
const rhGet=()=>Math.min(23,Math.max(0,+CFG.rem.hour||0));
const hourLabel=()=>{const h=rhGet();return (h%12||12)+':00 '+(h>=12?'م':'ص')};
const alertsOn=()=>new Date().getHours()>=rhGet();
const caseSt=id=>(S.cases.find(x=>x.id==id)||{}).status;
const liveSes=s=>caseSt(s.caseId)!='منتهية';
const tom=()=>S.sessions.filter(s=>!s.done&&s.date==d(1)&&liveSes(s));
const nodL=()=>S.sessions.filter(s=>s.pend&&!s.postRem&&caseSt(s.caseId)!='منتهية');
function pendSweep(){if(!ready||!CFG.ses.autoPend)return;let ch=false;S.sessions.forEach(s=>{if(!s.pend&&!s.done&&!s.postRem&&s.date<=today){s.pend=true;s.pd=s.date;ch=true}});if(ch&&!OFFLINE)save()}
const postSent=s=>S.msgs.some(x=>x.sid==s.id&&x.type=='تأجيل');
const sesStat=s=>{const pr=s.postRem?` <span class="badge n">تم إرسال التذكير ✓ ${esc(s.postRem)}</span>`:'';
if(sTab=='nod')return s.done?badge('سُجِّل القرار – بانتظار تأكيد التذكير'):s.date>today?badge('عُدِّل الموعد – بانتظار تأكيد التذكير'):postSent(s)?badge('فُتح واتساب – بانتظار التأكيد'):badge('بانتظار القرار');
return (s.done?badge('تمت: '+(s.result||'')):badge(s.date<today?'متأخرة':'قادمة'))+pr};
const postBtn=s=>(s.done&&s.dec&&s.dec!='تأجيل'?`<button class="btn gd s" onclick="waOpen('${s.id}','قرار')">إرسال القرار للعميل</button>`:`<button class="btn gd s" onclick="waOpen('${s.id}','تأجيل')">تذكير بتأجيل الجلسة</button>`)+` <button class="btn o s" onclick="markPost('${s.id}')">✓ تأكيد إرسال التذكير</button>`;
const undoPost=s=>s.postRem?` <button class="btn o s" onclick="unmarkPost('${s.id}')">إلغاء علامة التذكير</button>`:'';
async function markPost(id,quiet){const s=S.sessions.find(x=>x.id==id);if(!s)return;if(!quiet&&!await kbC('تأكيد: تم إرسال تذكير تأجيل هذه الجلسة للعميل؟ ستخرج من قائمة «بدون ملاحظات أو قرارات».'))return;
s.postRem=today;if(!S.msgs.some(x=>x.sid==id&&x.type=='تأجيل'))S.msgs.push({sid:id,caseId:s.caseId,type:'تأجيل',at:today});save();render()}
function unmarkPost(id){const s=S.sessions.find(x=>x.id==id);if(!s)return;delete s.postRem;save();render()}
const waBtn=s=>s.done?(s.result?`<button class="btn gd s" onclick="waOpen('${s.id}','قرار')">إرسال قرار / تأجيل</button>`:''):(s.date>=today?`<button class="btn gd s" onclick="waOpen('${s.id}','تذكير')">${s.date==d(1)?'تذكير بجلسة الغد':'تذكير بالجلسة'}</button>`:'');
const sessRows=a=>a.map(s=>`<tr${S.cases.some(c=>c.id==s.caseId)?` class="k" onclick="go('case:${s.caseId}')"`:''}><td>${esc(s.date)}</td><td>${esc(cl((S.cases.find(x=>x.id==s.caseId)||{}).client))}</td><td>${esc(cs(s.caseId))}</td><td>${esc(s.req)}</td><td onclick="event.stopPropagation()">${waBtn(s)}</td></tr>`);
const SH=['التاريخ','العميل','القضية','المطلوب',''];
function logMsg(id,type){const s=S.sessions.find(x=>x.id==id)||{};const m=S.msgs.find(x=>x.sid==id&&x.type==type);if(m)m.at=today;else S.msgs.push({sid:id,caseId:s.caseId,type,at:today});save()}
function waOpen(id,kind){const s=S.sessions.find(x=>x.id==id);if(!s)return;const k=S.cases.find(x=>x.id==s.caseId)||{},c=S.clients.find(x=>x.id==k.client)||{};
const ref=`رقم ${k.no||''}/${k.year||''} (${k.subject||''})`,where=[k.court,k.circuit].filter(Boolean).join(' – '),sig=CFG.office.full;
const dn=s.next||(s.pd&&s.date>s.pd?s.date:'');
const V=nd=>({client:c.name||'',office:sig,ref,where,date:fmtD(s.date),day:s.date==d(1)?'الغد':'يوم',olddate:fmtD(s.pd||s.date),newdate:nd?fmtD(nd):'',req:s.req||'',decision:s.dec||s.result||'',details:s.txt||'',todo:s.todo||''});
const pTxt=nd=>tpl(nd?CFG.wa.postpone:CFG.wa.postponeNo,V(nd));
let txt;
if(kind=='تذكير')txt=tpl(CFG.wa.remind,V());
else if(kind=='تأجيل')txt=pTxt(dn);else txt=tpl(CFG.wa.decision,V(s.next));
const ph=[c.phone,c.phone2].filter(Boolean),old=S.msgs.find(x=>x.sid==id&&x.type==kind);
const m=modal(`<h3>${kind=='تذكير'?'تذكير بالجلسة':kind=='تأجيل'?'تذكير بتأجيل الجلسة':'قرار / تأجيل الجلسة'} عبر واتساب</h3>${old?`<div class="note">سبق فتح رسالة من هذا النوع لهذه الجلسة بتاريخ ${esc(old.at)}. تأكد قبل الإرسال حتى لا تتكرر.</div>`:''}${kind=='تأجيل'?'<div class="note">تبقى الجلسة في قائمة «بدون ملاحظات أو قرارات» حتى تضغط «تأكيد إرسال تذكير التأجيل» أو تسجّل قرارًا/جلسة جديدة.</div>':''}<label>إلى</label>${ph.length?`<select id="wp">${ph.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select><small id="wn" style="color:var(--mu)"></small>`:'<div class="note">لا يوجد رقم هاتف مسجّل لهذا العميل. أضفه من ملف العميل.</div>'}${kind=='تأجيل'?'<label>موعد الجلسة الجديدة (إن عُرف – اختياري)</label><input type="date" id="wnd" value="'+dn+'">':''}<label>نص الرسالة (قابل للتعديل قبل الإرسال)</label><textarea id="wt" rows="9">${esc(txt)}</textarea><div class="bar" style="margin-top:12px"><a class="btn" id="wgo" target="_blank" rel="noopener noreferrer" href="#" ${ph.length?'':'aria-disabled="true"'}>فتح واتساب</a><button class="btn o" id="wcp">نسخ نص الرسالة</button>${kind=='تأجيل'||(kind=='قرار'&&s.pend&&!s.postRem)?'<button type="button" class="btn gd" id="wdone">'+(kind=='تأجيل'?'✓ تأكيد إرسال تذكير التأجيل':'✓ تأكيد إرسال القرار')+'</button>':''}<button class="btn o" id="wx">إغلاق</button></div><p style="color:var(--mu);font-size:13px">لا يُرسل شيء تلقائيًا: تفتح المحادثة برسالتك وتضغط إرسال بنفسك. إن لم يفتح واتساب (مثلًا داخل معاينة محصورة) فاستخدم «نسخ نص الرسالة» ثم الصقها في المحادثة.</p>`);
m.querySelector('#wx').onclick=()=>m.remove();const sel=m.querySelector('#wp'),ta=m.querySelector('#wt'),gb=m.querySelector('#wgo'),cp=m.querySelector('#wcp');
const link=()=>'https://wa.me/'+(sel?intl(sel.value):'')+'?text='+encodeURIComponent(ta.value);
const upd=()=>{if(sel){m.querySelector('#wn').textContent='يُفتح بالرقم +'+intl(sel.value);gb.href=link()}};
if(sel){sel.onchange=upd;ta.oninput=upd;upd()}
const nd=m.querySelector('#wnd');if(nd)nd.onchange=()=>{ta.value=pTxt(nd.value);upd()};
const wd=m.querySelector('#wdone');if(wd)wd.onclick=()=>{markPost(id,1);m.remove()};
gb.onclick=e=>{if(!sel){e.preventDefault();return}gb.href=link();logMsg(id,kind);gb.textContent='فُتح واتساب ✓'};
cp.onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){try{ta.select();ok=document.execCommand('copy')}catch(e2){}}cp.textContent=ok?'تم النسخ ✓':'تعذّر النسخ، حدّد النص وانسخه يدويًا'}}
const mt=n=>Number(n||0).toLocaleString('ar-EG')+' ج.م';
const byDate=(a,b)=>a.date>b.date?1:a.date<b.date?-1:0;
const tlItems=k=>{const a=k.timeline.map(x=>({t:x.t,x:x.x,f:0}));if(tlFin){S.pays.filter(p=>p.caseId==k.id).forEach(p=>a.push({t:p.date,x:'💰 تحصيل '+mt(p.amt)+(p.notes?' – '+p.notes:''),f:1}));S.exps.filter(e=>e.caseId==k.id).forEach(e=>a.push({t:e.date,x:'🧾 مصروف '+mt(e.amt)+(e.cat?' ('+e.cat+')':'')+(e.notes?' – '+e.notes:'')+' · '+e.kind,f:1}))}return a.sort((u,v)=>u.t<v.t?1:u.t>v.t?-1:0)};
function payList(cid){const k=S.cases.find(x=>x.id==cid);if(!k)return;const a=S.pays.filter(p=>p.caseId==cid).sort(byDate),tot=a.reduce((s,p)=>s+ +p.amt,0);
const m=modal(`<h3>دفعات التحصيل – ${esc(cs(cid))}</h3>${tbl(['التاريخ','المبلغ','الطريقة','البيان',''],a.map(p=>`<tr><td>${esc(p.date)}</td><td>${money(p.amt)}</td><td>${esc(p.method)}</td><td>${esc(p.notes)}</td><td><button class="btn o s" data-e="${p.id}">تعديل</button> <button class="btn r s" data-d="${p.id}">×</button></td></tr>`))}<div class="sum">إجمالي المحصّل: <b>${money(tot)}</b> · الأتعاب المتفق عليها: ${money(k.fee)} · المتبقي: <b>${money(k.fee-tot)}</b></div><div class="bar" style="margin-top:12px"><button class="btn" id="pa">+ إضافة تحصيل</button><button class="btn o" id="px">إغلاق</button></div>`);
m.firstChild.style.maxWidth='720px';m.querySelector('#px').onclick=()=>m.remove();
m.querySelector('#pa').onclick=()=>{m.remove();openForm('pays',{id:uid(),caseId:cid,date:today,method:'نقدًا'},()=>payList(cid))};
m.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{m.remove();openForm('pays',S.pays.find(x=>x.id==b.dataset.e),()=>payList(cid))});
m.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(await kbC('حذف هذه الدفعة؟')){S.pays=S.pays.filter(x=>x.id!=b.dataset.d);save();m.remove();render();payList(cid)}})}
let expTab='req';const EXP_LATE=14;
const expOff=e=>e.kind=='مصروف للمكتب';
const expPd=e=>expOff(e)?0:(e.pst=='مسدد'?(+e.amt||0):Math.min(+e.paidAmt||0,+e.amt||0));
const expRem=e=>expOff(e)?0:Math.max(0,(+e.amt||0)-expPd(e));
const expIsReq=e=>!expOff(e)&&e.pst!='مسدد';
const expDays=dt=>dt?Math.floor((new Date(today+'T00:00')-new Date(dt+'T00:00'))/864e5):0;
function expFormSync(m){const q=n=>m.querySelector('[name='+n+']'),w=n=>{const e=q(n);return e&&e.closest('.fld')},kd=q('kind'),ps=q('pst');if(!kd||!ps)return;
const sh=(n,v)=>{const e=w(n);if(e)e.style.display=v?'':'none'};
const sync=()=>{const off=kd.value=='مصروف للمكتب',paid=ps.value=='مسدد';sh('pst',!off);sh('pdate',!off&&paid);sh('pmeth',!off&&paid);if(!off&&paid){const di=q('pdate');if(di&&!di.value)di.value=today}};
kd.addEventListener('change',sync);ps.addEventListener('change',sync);sync()}
function expNorm(r,prev){if(r.kind=='مصروف للمكتب'){r.pst='';r.pdate='';r.pmeth='';r.paidAmt=0;return}
const a=+r.amt||0;
if(r.pst=='مسدد'){r.paidAmt=a;if(!r.pdate)r.pdate=today;return}
r.pst='مطلوب';
if(prev&&prev.pst=='مسدد')r.paidAmt=0;
r.paidAmt=Math.min(+r.paidAmt||0,a);
if(a>0&&r.paidAmt>=a){r.pst='مسدد';if(!r.pdate)r.pdate=today}
else if(!r.paidAmt){r.pdate='';r.pmeth=''}}
function expList(cid){const k=S.cases.find(x=>x.id==cid);if(!k)return;
if(!['req','paid','off'].includes(expTab))expTab='req';
const a=S.exps.filter(e=>e.caseId==cid).sort(byDate),req=a.filter(expIsReq),pdl=a.filter(e=>!expOff(e)&&e.pst=='مسدد'),off=a.filter(expOff);
const sumRem=req.reduce((s,e)=>s+expRem(e),0),sumPd=a.reduce((s,e)=>s+expPd(e),0),sumOff=off.reduce((s,e)=>s+(+e.amt||0),0);
const late=req.filter(e=>expDays(e.date)>EXP_LATE).length;
const ed=e=>`<button class="btn o s" data-e="${e.id}">تعديل</button> <button class="btn r s" data-d="${e.id}">×</button>`;
const wrap=h=>`<div style="display:flex;gap:4px;flex-wrap:wrap">${h}</div>`;
let body;
if(expTab=='req')body=(late?`<div class="note">⚠ ${late} مصروف متأخر السداد أكثر من ${EXP_LATE} يومًا.</div>`:'')+tbl(['التاريخ','النوع','البيان','القيمة','المتبقي','آخر تذكير',''],req.map(e=>{const dl=expDays(e.date);return `<tr><td>${esc(e.date)}${dl>EXP_LATE?` <span class="badge x">متأخر ${dl} يوم</span>`:''}</td><td>${esc(e.cat)||'—'}</td><td>${esc(e.notes)}</td><td>${money(e.amt)}</td><td>${money(expRem(e))}${expPd(e)>0?`<br><small style="color:var(--mu)">مسدد ${mt(expPd(e))}</small>`:''}</td><td>${e.rmN?`<small>${esc(e.rmAt)}<br>(${e.rmN==1?'مرة واحدة':e.rmN+' مرات'})</small>`:'—'}</td><td>${wrap(`<button class="btn s" data-p="${e.id}">تسجيل سداد</button><button class="btn gd s" data-r="${e.id}">إرسال تذكير</button>`+ed(e))}</td></tr>`}));
else if(expTab=='paid')body=tbl(['تاريخ الصرف','النوع','البيان','القيمة','تاريخ السداد','الطريقة',''],pdl.map(e=>`<tr><td>${esc(e.date)}</td><td>${esc(e.cat)||'—'}</td><td>${esc(e.notes)}</td><td>${money(e.amt)}</td><td>${esc(e.pdate)||'—'}</td><td>${esc(e.pmeth)||'—'}</td><td>${wrap(ed(e))}</td></tr>`));
else body=tbl(['التاريخ','النوع','البيان','القيمة',''],off.map(e=>`<tr><td>${esc(e.date)}</td><td>${esc(e.cat)||'—'}</td><td>${esc(e.notes)}</td><td>${money(e.amt)}</td><td>${wrap(ed(e))}</td></tr>`));
const tb=(id,l,n)=>`<button class="tab ${expTab==id?'on':''}" data-t="${id}">${l} <span class="cnt">${n}</span></button>`;
const m=modal(`<h3>مصروفات القضية – ${esc(cs(cid))}</h3><div class="sum">مطلوب سداده من العميل: <b style="color:var(--red)">${money(sumRem)}</b> · المسدد: <b>${money(sumPd)}</b> · مصروفات المكتب: ${money(sumOff)}</div><div class="tabs" style="margin-top:12px">${tb('req','مطلوب سدادها',req.length)}${tb('paid','مسددة',pdl.length)}${tb('off','مصروفات المكتب',off.length)}</div>${body}<p style="color:var(--mu);font-size:13px;margin:8px 0 0">المصروفات المدفوعة نيابة عن العميل لا تُحسب أتعابًا للمكتب.</p><div class="bar" style="margin-top:12px"><button class="btn" id="ea">+ إضافة مصروف</button>${expTab=='req'&&sumRem>0?'<button class="btn gd" id="ra">تذكير بالإجمالي</button>':''}<button class="btn o" id="ex">إغلاق</button></div>`);
m.firstChild.style.maxWidth='900px';m.querySelector('#ex').onclick=()=>m.remove();
m.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{expTab=b.dataset.t;m.remove();expList(cid)});
m.querySelector('#ea').onclick=()=>{m.remove();openForm('exps',{id:uid(),caseId:cid,date:today,kind:expTab=='off'?'مصروف للمكتب':'نيابة عن العميل',pst:expTab=='paid'?'مسدد':'مطلوب'},()=>expList(cid))};
const ra=m.querySelector('#ra');if(ra)ra.onclick=()=>{m.remove();expRemind(cid,req.filter(e=>expRem(e)>0).map(e=>e.id))};
m.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{m.remove();openForm('exps',S.exps.find(x=>x.id==b.dataset.e),()=>expList(cid))});
m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{m.remove();expPay(b.dataset.p,()=>expList(cid))});
m.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{m.remove();expRemind(cid,[b.dataset.r])});
m.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(await kbC('حذف هذا المصروف؟')){S.exps=S.exps.filter(x=>x.id!=b.dataset.d);save();m.remove();render();expList(cid)}})}
function expPay(id,back){const e=S.exps.find(x=>x.id==id);if(!e)return;const rem=expRem(e);
const m=modal(`<h3>تسجيل سداد</h3><p>${esc(e.cat?e.cat+' – ':'')}${esc(e.notes)}<br>القيمة ${money(e.amt)} · المتبقي ${money(rem)}</p><label>المبلغ المسدد (اتركه كما هو للسداد الكامل، أو اكتب جزءًا منه)</label><input id="pa" type="number" min="0" step="any" value="${rem}"><label>تاريخ السداد</label><input id="pd" type="date" value="${today}"><label>طريقة السداد</label><select id="pm"><option>نقدي</option><option>تحويل</option></select><div class="bar" style="margin-top:12px"><button class="btn" id="pok">تسجيل السداد</button><button class="btn o" id="pcx">إلغاء</button></div>`);
m.querySelector('#pcx').onclick=()=>{m.remove();back&&back()};
m.querySelector('#pok').onclick=()=>{const v=+m.querySelector('#pa').value||0;if(v<=0){alert('أدخل مبلغًا أكبر من صفر.');return}if(v>rem+0.001){alert('المبلغ أكبر من المتبقي ('+mt(rem)+').');return}
e.paidAmt=expPd(e)+v;e.pdate=m.querySelector('#pd').value||today;e.pmeth=m.querySelector('#pm').value;
if(e.paidAmt>=(+e.amt||0)-0.001){e.paidAmt=+e.amt||0;e.pst='مسدد'}else e.pst='مطلوب';
save();m.remove();render();back&&back()}}
/* ===== تذكير المصروفات: ملف PDF (A4، متعدد الصفحات) يُرسم داخل المتصفح بدون مكتبات ===== */
async function expPages(k,c,it){
const o=CFG.office||{},p=CFG.print||{},TF=tfStack(p.tfont),BF="Amiri,'Aref Ruqaa',serif",HF=BF;
const fs=clampN(window.__kbExpFs||p.fs,9,20,12)*4/3*1.1,fw=+p.fw===700?700:400,lh=clampN(p.lh,1.2,2.4,1.55),mar=clampN(p.mar,5,30,14)*3.78;
const[W,H]={A5:[559,794],Letter:[816,1056]}[p.size]||[794,1123];
const loadImg=u=>new Promise(res=>{if(!u)return res(null);const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=u;setTimeout(()=>res(null),4000)});
const fam=TF.split(',')[0];
try{await Promise.race([Promise.all(['400 30px '+fam,'400 14px Amiri','700 14px Amiri',fw+' 14px Amiri'].map(f=>document.fonts.load(f,'تذكير'))),new Promise(r=>setTimeout(r,4000))])}catch(e){}
const head=p.hdr?await loadImg(o.head):null,logo=p.hdr&&!head?await loadImg(o.logo):null;
const G='#14213D',GD='#B59A5B',TX='#111827',BD='#D9CBA5',R=W-mar,IW=W-2*mar,row=fs*lh*1.15,pages=[];let x,y;
const font=(sz,w,f)=>x.font=w+' '+sz+'px '+(f||BF);
const text=(t,px,py,sz,w,col,al,f)=>{font(sz,w,f);x.fillStyle=col;x.textAlign=al||'right';x.fillText(t,px,py)};
/* سطر واحد يصغر خطه حتى يتسع */
const fit=(t,px,py,max,sz,w,col,al,f)=>{font(sz,w,f);while(sz>8&&x.measureText(t).width>max){sz--;font(sz,w,f)}text(t,px,py,sz,w,col,al,f);
if(f===TF){x.strokeStyle=col;x.lineWidth=sz*0.022;x.lineJoin='round';x.strokeText(t,px,py)}};
const box=(px,py,w,h,col)=>{x.fillStyle=col;x.fillRect(px,py,w,h)};
const frame=(px,py,w,h,col)=>{x.strokeStyle=col;x.lineWidth=1;x.strokeRect(px,py,w,h)};
const kline=py=>{box(mar,py,IW,2,GD);box(mar,py+5,IW,1,GD)};
const wrap=(t,max,sz,w)=>{font(sz,w);const out=[];let l='';String(t).split(/\s+/).filter(Boolean).forEach(wd=>{const n=l?l+' '+wd:wd;if(x.measureText(n).width<=max){l=n;return}if(l)out.push(l);l=wd;
while(x.measureText(l).width>max&&l.length>1){let i=l.length-1;while(i>1&&x.measureText(l.slice(0,i)).width>max)i--;out.push(l.slice(0,i));l=l.slice(i)}});if(l)out.push(l);return out.length?out:['—']};
const num=n=>String(n==null?'':n).replace(/\d/g,v=>'٠١٢٣٤٥٦٧٨٩'[v]);
const dt=v=>v?new Date(v+'T00:00').toLocaleDateString('ar-EG'):'—';
const hfs=clampN(p.fs,9,20,12)*4/3*1.1,ftH=p.ftr?hfs*3.6+10:clampN(p.fsp,0,80,0)*3.78,bottom=H-mar*0.7-ftH;
const page=()=>{const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;x=cv.getContext('2d');x.scale(2,2);x.direction='rtl';x.textBaseline='middle';box(0,0,W,H,'#fff');pages.push(cv);y=mar*0.7};
page();
/* الترويسة من الإعدادات */
if(!p.hdr)y+=clampN(p.hs,0,120,0)*3.78;
else if(head){const s=Math.min(IW/head.width,151/head.height);x.drawImage(head,(W-head.width*s)/2,y,head.width*s,head.height*s);y+=head.height*s+8}
else{const lw=logo?Math.min(120,logo.width*(76/logo.height)):0,lhg=logo?logo.height*(lw/logo.width):0,tw0=IW-(lw?lw+14:0),cx=mar+tw0/2,ns=hfs*1.6,bh=Math.max(ns*1.5+(o.role?hfs*1.6:0),lhg);
if(logo)x.drawImage(logo,R-lw,y+(bh-lhg)/2,lw,lhg);
let ty=y+(bh-ns*1.5-(o.role?hfs*1.6:0))/2;fit(o.name||'',cx,ty+ns*0.75,tw0,ns,400,G,'center',TF);ty+=ns*1.5;
if(o.role)fit(o.role,cx,ty+hfs*0.7,tw0,hfs,700,'#7A6330','center');
y+=bh+8;kline(y);y+=14}
const arDate=v=>new Date(v+'T00:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
text((o.city?o.city+' – ':'')+arDate(today),mar,y+fs*0.7,fs*0.95,600,TX,'left');
const seq=S.msgs.filter(q=>q.caseId==k.id&&q.type=='مطالبة مصروفات').length+1;
text('بيان رقم: '+num((k.no||'')+'/'+(k.year||'')+' – '+seq),R,y+fs*0.7,fs*0.95,700,G);y+=fs*1.5;
const ts=fs*1.6,title='بيان مصروفات قضائية مستحقة';
font(ts,400,TF);const tw=Math.min(IW,x.measureText(title).width+56),tH=ts*1.6;
frame((W-tw)/2,y,tw,tH,GD);frame((W-tw)/2+3,y+3,tw-6,tH-6,BD);fit(title,W/2,y+tH/2,tw-24,ts,400,G,'center',TF);y+=tH+10;
/* بيانات القضية */
const half=IW/2;
const cell=(lb,v,i)=>{font(fs,700);const lw=x.measureText(lb+': ').width+6;return{lb,px:R-12-i*half,lw,ls:wrap(v||'—',half-24-lw,fs,fw)}};
const rows=[[cell('الموكل',c.name,0),cell('رقم القضية',num(k.no)+' لسنة '+num(k.year),1)],[cell('المحكمة',k.court,0),cell('الموضوع',k.subject,1)],[cell('النوع',k.type,0),cell('الدائرة',num(k.circuit),1)]];
const hs=rows.map(r=>Math.max(...r.map(q=>q.ls.length))*row+8),ih=hs.reduce((a,v)=>a+v,0);
box(mar,y,IW,ih,'#FCFBF7');frame(mar,y,IW,ih,GD);box(R-3,y,3,ih,G);box(mar+half,y+6,1,ih-12,BD);let cy=y;
rows.forEach((r,i)=>{if(i)box(mar+8,cy,IW-16,1,'#EDE6D3');r.forEach(q=>{const t=cy+4+row/2;text(q.lb+':',q.px,t,fs,700,G);q.ls.forEach((l,j)=>text(l,q.px-q.lw,t+j*row,fs,fw,TX))});cy+=hs[i]});
y+=ih+12;
text('المصروفات المستحقة',R,y+fs*0.9,fs*1.1,700,G,'right',"Amiri,serif");y+=fs*1.8;
const cw=[IW*0.07,IW*0.53,IW*0.2,IW*0.2],cr=[R,R-cw[0],R-cw[0]-cw[1],R-cw[0]-cw[1]-cw[2]];
const mid=i=>cr[i]-cw[i]/2;
const cells=(py,h,bg)=>cw.forEach((w,i)=>{if(bg)box(cr[i]-w,py,w,h,bg);frame(cr[i]-w,py,w,h,BD)});
const thH=row+6;
const thead=()=>{cells(y,thH,G);['م','البيان','تاريخ المصروف','المبلغ المستحق'].forEach((t,i)=>fit(t,mid(i),y+thH/2,cw[i]-6,fs*0.95,700,'#fff','center'));y+=thH};
const newPage=table=>{page();text('تابع بيان المصروفات القضائية – قضية '+num(k.no)+' لسنة '+num(k.year),W/2,y+fs,fs*1.1,700,G,'center',HF);y+=fs*2.2;kline(y);y+=16;if(table)thead()};
thead();
let tot=0;const sz=fs*0.95;
const totH=fs*1.3*lh+8;
const note=wrap('نحيط سيادتكم علماً بقيمة المصروفات الإدارية والقضائية المستحقة على ذمة القضية الموضحة أعلاه، ونرجو من سيادتكم التكرم بموافاتنا بقيمتها في أقرب وقت لاستكمال باقي الإجراءات.',IW-10,fs,fw),noteH=note.length*row,payH=fs*3.5;
const sigH=fs*4.2,endH=totH+10+noteH+8+payH+10+row+8+sigH;
it.forEach((e,i)=>{const rem=expRem(e);tot+=rem;
let ls=wrap([e.cat,e.notes].filter(Boolean).join(' – ')||'مصروف',cw[1]-16,sz,fw);
if(expPd(e)>0)ls=ls.concat(wrap('(المتبقي من '+mt(e.amt)+')',cw[1]-16,sz,fw));
/* آخر بند ينتقل مع الإجمالي بدل أن تبقى الخاتمة وحدها في صفحة */
if(i&&i==it.length-1&&y+ls.length*row+8+endH>bottom)newPage(true);
let first=true;while(ls.length){let n=Math.floor((bottom-y-8)/row);
if(n<Math.min(ls.length,3)){newPage(true);n=Math.floor((bottom-y-8)/row)}
const part=ls.splice(0,Math.max(1,n)),h=part.length*row+8,ty=y+4+row/2;
cells(y,h);
if(first){text(num(i+1),mid(0),ty,sz,fw,TX,'center');fit(dt(e.date),mid(2),ty,cw[2]-8,sz,fw,TX,'center');fit(mt(rem),mid(3),ty,cw[3]-8,sz,700,TX,'center')}
part.forEach((l,j)=>text(l,cr[1]-8,ty+j*row,sz,fw,TX));
y+=h;first=false}});
if(y+endH>bottom)newPage(false);
box(mar,y,IW,totH,'#F4EBD3');frame(mar,y,IW,totH,GD);box(mar+cw[3],y,1,totH,GD);
text('الإجمالي المطلوب سداده',mar+cw[3]+(IW-cw[3])/2,y+totH/2,fs*1.15,700,G,'center');
fit(mt(tot),mar+cw[3]/2,y+totH/2,cw[3]-8,fs*1.2,700,G,'center');
y+=totH+10;note.forEach((l,i)=>text(l,W/2,y+row/2+i*row,fs,400,TX,'center'));y+=noteH+8;
box(mar+30,y,IW-60,payH,'#FCFBF7');frame(mar+30,y,IW-60,payH,GD);
text('طرق السداد المتاحة',W/2,y+payH*0.3,fs,700,G,'center',"Amiri,serif");
fit('نقداً بمقر المكتب، أو عبر التحويل (إنستا باي) على الرقم: 01066198215',W/2,y+payH*0.7,IW-80,fs,700,TX,'center');
y+=payH+10;
fit('هذا البيان خاص بالمصروفات ولا يشمل أتعاب المحاماة.',W/2,y+row/2,IW,fs,700,G,'center');y+=row+8;
text('وتفضلوا بقبول فائق الاحترام،',W/2,y+fs,fs,400,TX,'center');
text('توقيع المكتب',mar+90,y+fs*2,fs,700,G,'center');box(mar+20,y+fs*3.9,140,1,TX);
pages.forEach((cv,i)=>{x=cv.getContext('2d');const fy=H-mar*0.7-ftH+4;
if(p.ftr){kline(fy);fit(o.addr||'',W/2,fy+hfs*1.5,IW,hfs*0.88,500,TX,'center');fit('هاتف: '+(o.tel||'')+(o.email?' — '+o.email:''),W/2,fy+hfs*2.9,IW,hfs*0.88,500,TX,'center')}
if(pages.length>1)text(num(i+1)+' / '+num(pages.length),mar,H-mar*0.35,10,600,G,'left')});
return pages}
/* يبني ملف PDF من صور الصفحات (JPEG) */
function pagesPdf(pages){const enc=new TextEncoder(),parts=[],off=[];let len=0;
const put=v=>{const u=typeof v=='string'?enc.encode(v):v;parts.push(u);len+=u.length};
const obj=(n,dict,stream)=>{off[n]=len;put(n+' 0 obj\n'+dict+'\n');if(stream){put('stream\n');put(stream);put('\nendstream\n')}put('endobj\n')};
const[PW,PH]={A5:[420,595],Letter:[612,792]}[(CFG.print||{}).size]||[595,842];
put('%PDF-1.4\n');
obj(1,'<</Type/Catalog/Pages 2 0 R>>');
obj(2,'<</Type/Pages/Count '+pages.length+'/Kids['+pages.map((p,i)=>(3+i*3)+' 0 R').join(' ')+']>>');
pages.forEach((cv,i)=>{const n=3+i*3,bin=atob(cv.toDataURL('image/jpeg',0.92).split(',')[1]),img=Uint8Array.from(bin,ch=>ch.charCodeAt(0)),draw='q '+PW+' 0 0 '+PH+' 0 0 cm /I Do Q';
obj(n,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</I '+(n+2)+' 0 R>>>>/Contents '+(n+1)+' 0 R>>');
obj(n+1,'<</Length '+draw.length+'>>',draw);
obj(n+2,'<</Type/XObject/Subtype/Image/Width '+cv.width+'/Height '+cv.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+img.length+'>>',img)});
const xref=len,count=3+pages.length*3;
put('xref\n0 '+count+'\n0000000000 65535 f \n');
for(let n=1;n<count;n++)put(String(off[n]).padStart(10,'0')+' 00000 n \n');
put('trailer\n<</Size '+count+'/Root 1 0 R>>\nstartxref\n'+xref+'\n%%EOF');
return new Blob(parts,{type:'application/pdf'})}
function expRemind(cid,ids){const k=S.cases.find(x=>x.id==cid)||{},c=S.clients.find(x=>x.id==k.client)||{};
const it=ids.map(i=>S.exps.find(x=>x.id==i)).filter(e=>e&&expRem(e)>0);if(!it.length){expList(cid);return}
const ref=(k.no||'')+'/'+(k.year||''),cap='بيان مصروفات قضائية مستحقة – قضية '+ref,fname=('بيان مصروفات قضائية مستحقة - قضية '+(k.no||'')+'-'+(k.year||'')).replace(/[\\/:*?"<>|]/g,'-')+'.pdf';
const ph=[c.phone,c.phone2].filter(Boolean),pv=it.filter(e=>e.rmN),lastD=pv.map(e=>e.rmAt||'').sort().pop(),maxN=pv.reduce((s,e)=>Math.max(s,e.rmN||0),0);
window.__kbExpFs=clampN((CFG.print||{}).fs,9,20,12);
const m=modal(`<h3>تذكير بالمصروفات المستحقة (PDF)</h3>${pv.length?`<div class="note">سبق فتح تذكير لـ ${pv.length==it.length?'هذه البنود':'بعض هذه البنود'} (آخر مرة ${esc(lastD)}، حتى ${maxN} ${maxN==1?'مرة':'مرات'}). تأكد قبل الإرسال حتى لا يتكرر.</div>`:''}<label>إلى</label>${ph.length?`<select id="wp">${ph.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select><small id="wn" style="color:var(--mu)"></small>`:'<div class="note">لا يوجد رقم هاتف مسجّل لهذا العميل. أضفه من ملف العميل.</div>'}<div class="kbfsctl"><span>مقدار خط هذا المستند</span><button type="button" id="wfsd">−</button><b id="wfsv">${window.__kbExpFs}</b><button type="button" id="wfsu">+</button><small>نقطة</small></div><div id="wpv" style="margin-top:10px;max-height:45vh;overflow:auto;background:#8881;padding:8px;border-radius:8px">جارٍ تجهيز الملف…</div><div class="bar" style="margin-top:12px"><a class="btn" id="wgo" target="_blank" rel="noopener noreferrer" href="#" aria-disabled="true">إرسال PDF على واتساب</a><button class="btn o" id="wsh" style="display:none">📤 مشاركة الملف</button><button class="btn o" id="wdl" disabled>⬇ حفظ PDF</button><button class="btn o" id="wx">إغلاق</button></div><p style="color:var(--mu);font-size:13px">زر الإرسال ينزّل الملف ويفتح محادثة العميل: أرفقه من 📎 ← مستند (أو اسحبه من التنزيلات) ثم اضغط إرسال.</p>`);
const sel=m.querySelector('#wp'),gb=m.querySelector('#wgo'),sh=m.querySelector('#wsh'),dl=m.querySelector('#wdl');let blob=null,logged=false;
const mark=()=>{if(!logged){logged=true;it.forEach(e=>{e.rmAt=today;e.rmN=(e.rmN||0)+1});S.msgs.push({sid:uid(),caseId:cid,type:'مطالبة مصروفات',at:today});save()}};
const down=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)};
const upd=()=>{if(sel){m.querySelector('#wn').textContent='يُفتح بالرقم +'+intl(sel.value);gb.href='https://wa.me/'+intl(sel.value)+'?text='+encodeURIComponent(cap)}};
if(sel){sel.onchange=upd;upd()}
m.querySelector('#wx').onclick=()=>{m.remove();expList(cid)};
gb.onclick=ev=>{if(!sel||!blob){ev.preventDefault();return}down();mark();gb.textContent='تم تنزيل الملف وفتح واتساب ✓'};
dl.onclick=()=>{if(blob)down()};
const gen=async()=>{try{m.querySelector('#wpv').textContent='جارٍ تجهيز الملف…';dl.disabled=true;const pages=await expPages(k,c,it);blob=pagesPdf(pages);
const pv2=m.querySelector('#wpv');pv2.textContent='';pages.forEach(p=>{const im=new Image();im.src=p.toDataURL('image/jpeg',0.85);im.alt=cap;im.style.cssText='display:block;width:100%;margin:0 0 8px';pv2.appendChild(im)});
dl.disabled=false;if(sel)gb.removeAttribute('aria-disabled');
const file=new File([blob],fname,{type:'application/pdf'});
if(navigator.canShare&&navigator.canShare({files:[file]})){sh.style.display='';sh.onclick=async()=>{try{await navigator.share({files:[file],title:cap});mark()}catch(e){}}}
}catch(e){m.querySelector('#wpv').textContent='تعذّر تجهيز ملف PDF: '+e.message}};
const wfs=d=>{window.__kbExpFs=clampN(Math.round((window.__kbExpFs+d)*2)/2,9,20,12);m.querySelector('#wfsv').textContent=window.__kbExpFs;gen()};
m.querySelector('#wfsd').onclick=()=>wfs(-0.5);m.querySelector('#wfsu').onclick=()=>wfs(0.5);
gen()}
/* ===== نسخة احتياطية كاملة (بيانات + ملفات المستندات) وتذكير ===== */
const bkAge=()=>{let v='';try{v=localStorage.getItem('kb_lastbk')||''}catch(e){}return v?-dayDiff(v):null};
function bkCard(){if(!ready)return '';const a=bkAge();if(a!==null&&a<7)return '';
return `<div class="card al"><h3>💾 تذكير بالنسخة الاحتياطية</h3><p style="margin:0 0 8px">${a===null?'لم تُنزَّل نسخة احتياطية من هذا الجهاز بعد.':'مضى '+a+' يوم على آخر نسخة نزّلتها من هذا الجهاز.'}</p><div class="bar"><button class="btn gd" onclick="bkDownload()">⬇ نسخة البيانات (JSON)</button><button class="btn o" onclick="bkFull()">⬇ نسخة كاملة مع المستندات (ZIP)</button></div></div>`}
function loadZip(){return new Promise((res,rej)=>{if(window.JSZip)return res();const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';sc.onload=res;sc.onerror=()=>rej(new Error('تعذّر تحميل أداة الضغط، تأكد من الاتصال بالإنترنت'));document.head.appendChild(sc)})}
let bkBusy=false;
async function bkFull(){if(bkBusy)return;bkBusy=true;try{await loadZip();const z=new JSZip(),all=docAll();
z.file('data.json',JSON.stringify({app:'kb-legal-office',version:2,at:new Date().toISOString(),data:S},null,1));
let ok=0;const bad=[];
for(let i=0;i<all.length;i++){const x=all[i];status('جارٍ تنزيل المستندات '+(i+1)+' / '+all.length+'…');
try{const {data,error}=await sb.storage.from(BK).download(x.path);if(error)throw error;
const nm=String(x.name||'file').replace(/[\\/:*?"<>|]/g,'_'),own=String(x.ent=='clients'?x.r.name:(x.r.no+'-'+x.r.year)).replace(/[\\/:*?"<>|]/g,'_');
z.file('docs/'+(x.ent=='clients'?'العملاء':'القضايا')+'/'+own+'/'+x.id+'_'+nm,data);ok++}catch(e){bad.push(x.name)}}
status('جارٍ إنشاء الملف…');
const blob=await z.generateAsync({type:'blob',compression:'DEFLATE'});
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='KB-full-backup-'+d(0)+'.zip';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
try{localStorage.setItem('kb_lastbk',d(0))}catch(e){}
if(bad.length)status('تمت النسخة، لكن تعذّر تنزيل '+bad.length+' مستند',1);else status('تم تنزيل النسخة الكاملة ✓ ('+ok+' مستند)');
if(bad.length)alert('تعذّر تنزيل هذه المستندات:\n'+bad.join('\n'));
render()}catch(e){status('تعذّرت النسخة الكاملة: '+(e.message||e),1)}bkBusy=false}
/* ===== نسخ احتياطي تلقائي يومي (Storage خاص، آخر 14 نسخة) ===== */
function bkTxt(el){const t=el.querySelector('#bk');if(!t)return;if(el.open){if(!t.value)t.value=JSON.stringify(S)}else t.value=''}
async function autoBackup(){if(!ready||!loadOK||fail||pending>0)return;
try{const day=d(0),nm='KB-auto-'+day+'.json';
const {data,error}=await sb.storage.from(BK).list('_backup',{limit:100});if(error)throw error;
const names=(data||[]).map(x=>x.name).filter(n=>/^KB-auto-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().reverse();
if(names.includes(nm))return;
const body=JSON.stringify({app:'kb-legal-office',version:2,at:new Date().toISOString(),auto:1,data:S});
const {error:e2}=await sb.storage.from(BK).upload('_backup/'+nm,new Blob([body],{type:'application/json'}),{upsert:true,contentType:'application/json'});if(e2)throw e2;
const old=names.slice(13).map(n=>'_backup/'+n);if(old.length)await sb.storage.from(BK).remove(old)}
catch(e){console.warn('النسخ التلقائي لم ينجح:',e&&e.message||e)}}
let bkTimer=null;
function schedBackup(){if(bkTimer)return;const run=()=>(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>autoBackup(),{timeout:15000});setTimeout(run,20000);bkTimer=setInterval(run,3*3600*1000)}
async function bkAutoList(){const m=modal('<h3>النسخ التلقائية على السحابة</h3><p>جارٍ التحميل…</p>');
try{const {data,error}=await sb.storage.from(BK).list('_backup',{limit:100});if(error)throw error;
const a=(data||[]).map(x=>x.name).filter(n=>/^KB-auto-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().reverse();
m.firstChild.innerHTML='<h3>النسخ التلقائية على السحابة</h3><p style="color:var(--mu);font-size:13.5px">نسخة يومية خاصة (آخر 14 يومًا). نزّل النسخة ثم استوردها من «استيراد نسخة من ملف».</p>'+(a.length?a.map(n=>`<div class="bar" style="margin:4px 0"><b>${esc(n.slice(8,18))}</b><button class="btn o s" data-n="${esc(n)}">⬇ تنزيل</button></div>`).join(''):'<p>لا توجد نسخ بعد.</p>')+'<div class="bar" style="margin-top:12px"><button class="btn o" id="bax">إغلاق</button></div>';
m.querySelector('#bax').onclick=()=>m.remove();
m.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{const r=await sb.storage.from(BK).download('_backup/'+b.dataset.n);if(r.error){alert('تعذّر التنزيل: '+r.error.message);return}dl(b.dataset.n,await r.data.text(),'application/json')})}
catch(e){m.firstChild.innerHTML='<h3>النسخ التلقائية</h3><p style="color:var(--red)">'+esc(e.message||String(e))+'</p><div class="bar"><button class="btn o" id="bax">إغلاق</button></div>';m.querySelector('#bax').onclick=()=>m.remove()}}
/* ===== أرشفة المستندات (Supabase Storage: bucket kb-docs) ===== */
const DOCT=['توكيل','بطاقة / إثبات شخصية','عقد','صحيفة دعوى / إعلان','حكم / قرار','مستند آخر'],BK='kb-docs';
const docRec=(ent,id)=>S[ent].find(x=>x.id==id);
const fmtSz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const docAll=()=>['clients','cases'].flatMap(ent=>S[ent].flatMap(r=>(r.docs||[]).map(x=>Object.assign({ent,r},x))));
const docSoon=n=>docAll().filter(x=>x.exp&&dayDiff(x.exp)<=n).sort((a,b)=>a.exp>b.exp?1:a.exp<b.exp?-1:0);
const docExpBadge=x=>{if(!x.exp)return '';const n=dayDiff(x.exp);return n<0?`<span class="badge x">انتهى منذ ${-n} يوم</span>`:n==0?'<span class="badge x">ينتهي اليوم</span>':n<=30?`<span class="badge w">ينتهي بعد ${n} يوم</span>`:`<span class="badge">ينتهي ${esc(x.exp)}</span>`};
function docCard(ent,id){const r=docRec(ent,id);if(!r)return '';const a=(r.docs||[]).slice().sort((x,y)=>x.date<y.date?1:-1);
return `<div class="card"><h3>🗄 المستندات <span class="cnt">${a.length}</span> <button class="btn s" onclick="docUpload('${ent}','${id}')">+ رفع مستند</button></h3>${tbl(['المستند','النوع','التاريخ','الصلاحية',''],a.map(x=>`<tr><td>${esc(x.name)}<br><small style="color:var(--mu)">${fmtSz(x.size||0)}${x.note?' · '+esc(x.note):''}</small></td><td>${esc(x.type)}</td><td>${esc(x.date)}</td><td>${docExpBadge(x)||'—'}</td><td><div class="act"><button class="btn s" onclick="docOpen('${x.id}','${ent}','${id}')">فتح</button><button class="btn r s" onclick="docDel('${ent}','${id}','${x.id}')">×</button></div></td></tr>`))}</div>`}
function docCompress(f){return new Promise(res=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size<300*1024)return res(f);const im=new Image(),u=URL.createObjectURL(f);im.onerror=()=>{URL.revokeObjectURL(u);res(f)};im.onload=()=>{const sc=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b&&b.size<f.size?new File([b],f.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):f),'image/jpeg',.82)};im.src=u})}
function docUpload(ent,id){const r=docRec(ent,id);if(!r)return;
const m=modal(`<h3>رفع مستند – ${esc(ent=='clients'?r.name:cs(id))}</h3><div class="ffg"><div class="fld w2"><label>الملفات (صور أو PDF، حتى 10 ميجا للملف) *</label><input type="file" id="du1" multiple accept="image/*,application/pdf,.doc,.docx"></div><div class="fld"><label>النوع</label><select id="du2">${DOCT.map(t=>`<option>${t}</option>`).join('')}</select></div><div class="fld"><label>تاريخ انتهاء الصلاحية (للتوكيلات، اختياري)</label><input type="date" id="du3"></div><div class="fld w2"><label>ملاحظة</label><input id="du4"></div></div><div class="bar fbar"><button class="btn" id="duok">رفع</button><button class="btn o" id="dux">إلغاء</button></div>`);
m.querySelector('#dux').onclick=()=>m.remove();
m.querySelector('#duok').onclick=async()=>{const fs=[...m.querySelector('#du1').files];if(!fs.length){alert('اختر ملفًا واحدًا على الأقل.');return}
if(fs.some(f=>f.size>25*1048576)){alert('أحد الملفات أكبر من الحد المسموح.');return}
const b=m.querySelector('#duok');b.disabled=true;b.textContent='جارٍ الرفع…';const ty=m.querySelector('#du2').value,ex=m.querySelector('#du3').value,nt=(m.querySelector('#du4').value||'').trim();let ok=0,err='';
for(const f0 of fs){try{const f=await docCompress(f0);if(f.size>10*1048576)throw new Error('الملف '+f0.name+' أكبر من 10 ميجا بعد الضغط');const e=(f.name.match(/\.([A-Za-z0-9]{1,5})$/)||[])[1]||'bin',did=uid(),path=ent+'/'+id+'/'+did+'.'+e.toLowerCase();
const {error}=await sb.storage.from(BK).upload(path,f,{contentType:f.type||'application/octet-stream'});if(error)throw error;
if(!r.docs)r.docs=[];r.docs.push({id:did,name:f0.name,path,type:ty,size:f.size,date:today,exp:ex,note:nt});ok++}catch(x){err=x.message||String(x)}}
if(ok){if(ent=='cases')r.timeline.push({t:today,x:'أُرشف '+ok+' مستند ('+ty+')'});save()}
if(err)alert('تعذّر رفع بعض الملفات: '+err+'\nتأكد من تنفيذ أمر إنشاء مكان التخزين في Supabase.');m.remove();render()}}
async function docOpen(did,ent,id){const r=docRec(ent,id),x=r&&(r.docs||[]).find(y=>y.id==did);if(!x)return;const w=window.open('','_blank');
const {data,error}=await sb.storage.from(BK).createSignedUrl(x.path,300);if(error||!data){if(w)w.close();alert('تعذّر فتح الملف: '+(error?error.message:''));return}
if(w)w.location=data.signedUrl;else location.href=data.signedUrl}
async function docDel(ent,id,did){const r=docRec(ent,id),x=r&&(r.docs||[]).find(y=>y.id==did);if(!x||!await kbC('حذف المستند «'+x.name+'» نهائيًا من الأرشيف؟ لا يمكن استعادته.'))return;
const {error}=await sb.storage.from(BK).remove([x.path]);if(error){alert('تعذّر حذف الملف: '+error.message);return}r.docs=r.docs.filter(y=>y.id!=did);save();render()}
function docDashCard(){const a=docSoon(30);if(!a.length)return '';return `<div class="card al"><h3>🗄 مستندات / توكيلات تنتهي قريبًا <span class="cnt">${a.length}</span></h3>${tbl(['المستند','الخاص بـ','الصلاحية'],a.slice(0,8).map(x=>`<tr class="k" onclick="go('${x.ent=='clients'?'client':'case'}:${x.r.id}')"><td>${esc(x.type)} – ${esc(x.name)}</td><td>${esc(x.ent=='clients'?x.r.name:cs(x.r.id))}</td><td>${esc(x.exp)}<br>${docExpBadge(x)}</td></tr>`))}</div>`}
/* ===== الأقساط ===== */
const instPay=i=>i.payId&&S.pays.some(p=>p.id==i.payId);
const instAll=()=>S.cases.flatMap(k=>(k.inst||[]).map(x=>Object.assign({k},x)));
const instOpen=()=>instAll().filter(x=>!instPay(x)&&S.cases.some(c=>c.id==x.k.id));
const instSoon=n=>instOpen().filter(x=>dayDiff(x.due)<=n).sort((a,b)=>a.due>b.due?1:a.due<b.due?-1:0);
const instOn=ds=>instOpen().filter(x=>x.due==ds);
const instBadge=x=>{if(instPay(x))return '<span class="badge n">مدفوع ✓</span>';const n=dayDiff(x.due);return n<0?`<span class="badge x">متأخر ${-n} يوم</span>`:n==0?'<span class="badge x">يستحق اليوم</span>':n<=7?`<span class="badge w">بعد ${n} يوم</span>`:`<span class="badge">بعد ${n} يوم</span>`};
const addM=(st,n)=>{const x=new Date(st+'T00:00'),dd=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(dd,last));return ymd(x)};
function instCard(k){const a=(k.inst||[]).slice().sort((x,y)=>x.due>y.due?1:x.due<y.due?-1:0),tot=a.reduce((s,x)=>s+ +x.amt,0),pd=a.filter(instPay).reduce((s,x)=>s+ +x.amt,0),rem=(+k.fee||0)-paid(k.id);
return `<div class="card"><h3>📅 الأقساط <span class="bar" style="display:inline-flex;margin-inline-start:8px"><button class="btn s" onclick="instGen('${k.id}')">جدولة أقساط</button><button class="btn o s" onclick="instForm('${k.id}')">+ قسط</button></span></h3>${tbl(['الاستحقاق','المبلغ','البيان','الحالة',''],a.map(x=>`<tr><td>${esc(x.due)}</td><td>${money(x.amt)}</td><td>${esc(x.note)}</td><td>${instBadge(x)}</td><td><div class="act">${instPay(x)?`<button class="btn o s" onclick="instUnpay('${k.id}','${x.id}')">إلغاء السداد</button>`:`<button class="btn s" onclick="instDo('${k.id}','${x.id}')">تسجيل السداد</button><button class="btn o s" onclick="instForm('${k.id}','${x.id}')">تعديل</button>`}<button class="btn r s" onclick="instDel('${k.id}','${x.id}')">×</button></div></td></tr>`))}${(()=>{const o=a.filter(x=>!instPay(x)&&x.due<today);return o.length?`<div class="note" style="color:var(--red);margin-top:10px">⚠ أقساط متأخرة: ${o.length} بإجمالي ${money(o.reduce((s,x)=>s+ +x.amt,0))}</div>`:''})()}<div class="sum">إجمالي الأقساط: <b>${money(tot)}</b> · المسدد منها: ${money(pd)} · المتبقي من الأقساط: <b>${money(tot-pd)}</b>${tot!=rem&&a.length?`<br><small style="color:var(--mu)">المتبقي على القضية (الأتعاب − المحصّل) = ${money(rem)}؛ ${tot-pd>rem?'مجموع الأقساط المتبقية يزيد عنه':'مجموع الأقساط المتبقية أقل منه'}.</small>`:''}</div></div>`}
function instGen(cid){const k=S.cases.find(x=>x.id==cid);if(!k)return;const rem=Math.max(0,(+k.fee||0)-paid(cid));
const m=modal(`<h3>جدولة أقساط – ${esc(cs(cid))}</h3><div class="ffg"><div class="fld"><label>المبلغ المراد تقسيمه (ج.م) *</label><input type="number" id="ig1" min="1" step="any" value="${rem||''}"></div><div class="fld"><label>عدد الأقساط *</label><input type="number" id="ig2" min="1" max="60" value="3"></div><div class="fld"><label>تاريخ أول قسط *</label><input type="date" id="ig3" value="${addM(today,1)}"></div><div class="fld"><label>الفاصل بين الأقساط (شهور)</label><input type="number" id="ig4" min="1" max="12" value="1"></div></div><div class="sum" id="igp"></div><div class="bar fbar"><button class="btn" id="igok">إنشاء الأقساط</button><button class="btn o" id="igx">إلغاء</button></div>`);
const g=i=>m.querySelector(i);
const calc=()=>{const t=+g('#ig1').value,n=Math.round(+g('#ig2').value),st=g('#ig3').value,iv=Math.max(1,Math.round(+g('#ig4').value)||1);if(!(t>0)||!(n>0)||!st)return null;const base=Math.floor(t*100/n)/100,out=[];let sum=0;for(let i=0;i<n;i++){let a=i==n-1?Math.round((t-sum)*100)/100:base;sum+=a;out.push({id:uid(),due:addM(st,i*iv),amt:a,note:'القسط '+(i+1)+' من '+n})}return out};
const upd=()=>{const o=calc();g('#igp').innerHTML=o?'سيُنشأ '+o.length+' قسط، الأول '+money(o[0].amt)+' بتاريخ '+o[0].due+'، والأخير '+money(o[o.length-1].amt)+' بتاريخ '+o[o.length-1].due:'أدخل البيانات'};
['#ig1','#ig2','#ig3','#ig4'].forEach(i=>g(i).oninput=upd);upd();g('#igx').onclick=()=>m.remove();
g('#igok').onclick=async()=>{const o=calc();if(!o){alert('أدخل المبلغ وعدد الأقساط وتاريخ أول قسط.');return}if((k.inst||[]).some(x=>!instPay(x))&&!await kbC('توجد أقساط غير مسددة سابقة. ستُضاف الأقساط الجديدة إليها. متابعة؟'))return;
k.inst=(k.inst||[]).concat(o);k.timeline.push({t:today,x:'جدولة '+o.length+' قسط بإجمالي '+mt(o.reduce((s,x)=>s+x.amt,0))});save();m.remove();render()}}
function instForm(cid,id){const k=S.cases.find(x=>x.id==cid);if(!k)return;const ex=id?(k.inst||[]).find(x=>x.id==id):null,r=ex||{id:uid(),due:addM(today,1),amt:0,note:''};
const m=modal(`<h3>${ex?'تعديل':'إضافة'} قسط – ${esc(cs(cid))}</h3><div class="ffg"><div class="fld"><label>تاريخ الاستحقاق *</label><input type="date" id="if1" value="${esc(r.due)}"></div><div class="fld"><label>المبلغ *</label><input type="number" id="if2" min="0" step="any" value="${r.amt}"></div><div class="fld w2"><label>البيان</label><input id="if3" value="${esc(r.note||'')}"></div></div><div class="bar fbar"><button class="btn" id="ifok">حفظ</button><button class="btn o" id="ifx">إلغاء</button></div>`);
m.querySelector('#ifx').onclick=()=>m.remove();
m.querySelector('#ifok').onclick=()=>{const du=m.querySelector('#if1').value,am=+m.querySelector('#if2').value;if(!du||!(am>0)){alert('أدخل تاريخ الاستحقاق ومبلغًا أكبر من صفر.');return}r.due=du;r.amt=am;r.note=(m.querySelector('#if3').value||'').trim();if(!k.inst)k.inst=[];if(!ex)k.inst.push(r);save();m.remove();render()}}
function instDo(cid,id){const k=S.cases.find(x=>x.id==cid),x=k&&(k.inst||[]).find(y=>y.id==id);if(!x)return;
const m=modal(`<h3>تسجيل سداد قسط – ${esc(cs(cid))}</h3><p>القسط: <b>${money(x.amt)}</b> المستحق في ${esc(x.due)}. سيُسجَّل كتحصيل فعلي في الحسابات.</p><div class="ffg"><div class="fld"><label>تاريخ السداد</label><input type="date" id="ip1" value="${today}"></div><div class="fld"><label>طريقة التحصيل</label><select id="ip2">${['نقدًا','تحويل بنكي','شيك','محفظة إلكترونية'].map(o=>`<option>${o}</option>`).join('')}</select></div></div><div class="bar fbar"><button class="btn" id="ipok">تأكيد السداد</button><button class="btn o" id="ipx">إلغاء</button></div>`);
m.querySelector('#ipx').onclick=()=>m.remove();
m.querySelector('#ipok').onclick=async()=>{const oth=S.pays.filter(p=>p.caseId==cid).reduce((a,p)=>a+ +p.amt,0);if(+k.fee>0&&oth+ +x.amt>+k.fee&&!await kbC('إجمالي التحصيلات ('+mt(oth+ +x.amt)+') سيتجاوز الأتعاب المتفق عليها ('+mt(k.fee)+'). هل تريد المتابعة؟'))return;
const p={id:uid(),caseId:cid,date:m.querySelector('#ip1').value||today,amt:+x.amt,method:m.querySelector('#ip2').value,notes:'سداد '+(x.note||'قسط')};stampRno(p);S.pays.push(p);x.payId=p.id;save();m.remove();render();offerReceipt(p.id)}}
async function instUnpay(cid,id){const k=S.cases.find(x=>x.id==cid),x=k&&(k.inst||[]).find(y=>y.id==id);if(!x||!await kbC('إلغاء سداد هذا القسط؟ سيُحذف التحصيل المرتبط به من الحسابات (يمكن استعادته من سلة المحذوفات).'))return;S.pays=S.pays.filter(p=>p.id!=x.payId);delete x.payId;save();render()}
async function instDel(cid,id){const k=S.cases.find(x=>x.id==cid);if(!k)return;const x=(k.inst||[]).find(y=>y.id==id);if(!x||!await kbC('حذف هذا القسط من الجدول؟'+(instPay(x)?' (التحصيل المسجَّل يبقى كما هو)':'')))return;k.inst=k.inst.filter(y=>y.id!=id);save();render()}
function instDashCard(){const a=instSoon(7);if(!a.length)return '';return `<div class="card al"><h3>📅 أقساط مستحقة <span class="cnt">${a.length}</span></h3>${tbl(['العميل','القضية','المبلغ','الاستحقاق',''],a.slice(0,8).map(x=>`<tr class="k" onclick="go('case:${x.k.id}')"><td>${esc(cl(x.k.client))}</td><td>${esc(cs(x.k.id))}</td><td>${money(x.amt)}</td><td>${esc(x.due)}<br>${instBadge(x)}</td><td onclick="event.stopPropagation()"><button class="btn s" onclick="instDo('${x.k.id}','${x.id}')">تسجيل السداد</button></td></tr>`))}<p style="color:var(--mu);font-size:12.5px;margin:8px 0 0">تشمل المتأخرة وما يستحق خلال 7 أيام.</p></div>`}
function instClientCard(cid){const a=instAll().filter(x=>x.k.client==cid).sort((x,y)=>x.due>y.due?1:x.due<y.due?-1:0);if(!a.length)return '';const ov=a.filter(x=>!instPay(x)&&x.due<today);return `<div class="card"><h3>📅 الأقساط${ov.length?` <span class="badge x">${ov.length} متأخر · ${money(ov.reduce((s,x)=>s+ +x.amt,0))}</span>`:''}</h3>${tbl(['القضية','الاستحقاق','المبلغ','الحالة'],a.map(x=>`<tr class="k" onclick="go('case:${x.k.id}')"><td>${esc(cs(x.k.id))}</td><td>${esc(x.due)}</td><td>${money(x.amt)}</td><td>${instBadge(x)}</td></tr>`))}</div>`}
P.alerts=function(){return head('التنبيهات','')+`<div class="note">${alertsOn()?'حان وقت التذكير. ':''}يظهر تنبيه جلسات الغد في لوحة التحكم الساعة ${hourLabel()} من اليوم السابق للجلسة بتوقيت جهازك، ويمكنك تغييرها من <a href="#" onclick="go('settings');return false">الإعدادات</a>. وإشعارات الهاتف الخارجية (إن فعّلتها من الإعدادات) تصلك 7 مساءً بجلسات ومهام الغد و9 صباحًا بجلسات ومهام اليوم والمتأخرة حتى والبرنامج مقفول.</div><div class="card"><h3>جلسات الغد (${tom().length})</h3>${tbl(SH,sessRows(tom()))}</div><div class="card"><h3>جلسات اليوم</h3>${tbl(SH,sessRows(S.sessions.filter(s=>!s.done&&s.date==today&&liveSes(s))))}</div>${admAlertCard(1)}${jdgCard()}${dlDashCard()}${instDashCard()}${docDashCard()}<div class="card"><h3>✔ المهام المستحقة (متأخرة واليوم)</h3>${tbl(['المهمة','العميل','الاستحقاق'],dueT().map(t=>`<tr class="k" onclick="go('tasks','due')"><td>${esc(t.title)} ${catTag(t)}</td><td>${esc(cl(t.client))}</td><td>${esc(t.due)} ${dueBadge(t)}</td></tr>`))}</div>`};
const kdeg=k=>k.degree||'أول درجة';
function lvlRoot(k){let n=0;while(k.parent&&n++<30){const p=S.cases.find(x=>x.id==k.parent);if(!p)break;k=p}return k}
function lvlTree(r){const o=[],seen=new Set(),w=(k,d)=>{if(seen.has(k.id))return;seen.add(k.id);o.push([k,d]);S.cases.filter(x=>x.parent==k.id).sort((a,b)=>String(a.reg||'').localeCompare(String(b.reg||''))).forEach(c=>w(c,d+1))};w(r,0);return o}
function lvlCard(k){const t=lvlTree(lvlRoot(k));
return `<div class="card"><h3>🪜 درجات التقاضي <span class="cnt">${t.length}</span> <span class="bar" style="display:inline-flex;margin-inline-start:8px"><button class="btn s" onclick="caseChild('${k.id}','استئناف')">+ استئناف</button><button class="btn o s" onclick="caseChild('${k.id}','نقض')">+ نقض</button><button class="btn o s" onclick="caseChild('${k.id}','تنفيذ')">+ تنفيذ</button></span></h3>`+(t.length>1?tbl(['الدرجة','القضية','المحكمة','الحالة'],t.map(([x,d])=>`<tr class="k" onclick="go('case:${x.id}')"><td style="padding-right:${9+d*18}px">${x.id==k.id?'◀ ':''}<span class="badge${x.id==k.id?'':' n'}">${esc(kdeg(x))}</span></td><td>${esc(x.no)}/${esc(x.year)}</td><td>${esc(x.court)||'—'}</td><td>${badge(x.status)}</td></tr>`)):'<p style="color:var(--mu);margin:0;font-size:13.5px">لا توجد درجات تقاضي مرتبطة. عند صدور حكم اضغط «+ استئناف» ليُنشأ ملف مستقل مرتبط بهذه القضية.</p>')+'</div>'}
function caseChild(pid,deg){const p=S.cases.find(x=>x.id==pid);if(!p)return;
const r={id:uid(),...E.cases.def(),client:p.client,opp:p.opp,role:p.role,subject:p.subject,type:p.type,lawyer:p.lawyer,parent:pid,degree:deg,fee:0};
openForm('cases',r,()=>{const q=S.cases.find(x=>x.id==pid);if(q){(q.timeline=q.timeline||[]).push({t:today,x:'قيد '+deg+' على القضية برقم '+(r.no||'')+'/'+(r.year||'')});save();render()}})}
const DLT=[['استئناف (مدني / تجاري / عمالي / أسرة)',40],['استئناف في مادة مستعجلة',15],['استئناف حكم جنحة (حضوري)',10],['معارضة في حكم جنحة غيابي',10],['نقض (مدني / تجاري / جنائي)',60],['طعن أمام المحكمة الإدارية العليا',60],['ميعاد آخر (تحدد الأيام)',0]];
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const dlRaw=(st,n)=>{const x=new Date(st+'T00:00');x.setDate(x.getDate()+(+n||0));return ymd(x)};
/* العطلات: الجمعة (السبت يوم عمل) + العطلات ثابتة التاريخ + ما يضيفه المستخدم. سطر يبدأ بـ - يلغي عطلة (رُحّلت أو عُمل فيها) */
const DL_FIXED=['01-07','01-25','04-25','05-01','06-30','07-23','10-06'];
const dlHolLines=t=>String(t||'').split(/[\s,،]+/).filter(x=>/^-?\d{4}-\d{2}-\d{2}$/.test(x));
function dlOff(ds,hol){const L=dlHolLines(hol);if(new Date(ds+'T00:00').getDay()==5)return true;if(L.includes('-'+ds))return false;return L.includes(ds)||DL_FIXED.includes(ds.slice(5))}
function dlAdj(st,n,hol){const raw=dlRaw(st,n),skip=[];let end=raw;while(dlOff(end,hol)&&skip.length<30){skip.push(end);end=dlRaw(end,1)}return{raw,end,skip}}
const dlEnd=(st,n)=>dlAdj(st,n,CFG.dl.hol).end;
const wd=x=>new Date(x+'T00:00').toLocaleDateString('ar-EG',{weekday:'long'});
const DLF={
civil:[['استئناف',40,'استئناف الأحكام المدنية والتجارية والعمالية والأسرة: 40 يومًا من صدور الحكم، ويبدأ من الإعلان في الأحكام الغيابية أو المعتبرة حضورية.'],['استئناف في مادة مستعجلة',15,'استئناف الأحكام في المواد المستعجلة: 15 يومًا من صدور الحكم.'],['نقض',60,'الطعن بالنقض: 60 يومًا من صدور الحكم الانتهائي (من الاستئناف).']],
jonah:[['معارضة',10,'المعارضة في الحكم الغيابي في الجنحة: 10 أيام من إعلان المتهم بالحكم (م 398 إجراءات جنائية).'],['استئناف',10,'استئناف حكم الجنحة: 10 أيام من النطق بالحكم الحضوري (م 406)، وفي الغيابي من انقضاء ميعاد المعارضة أو الفصل فيها.'],['معارضة استئنافية',10,'المعارضة في الحكم الاستئنافي الغيابي: 10 أيام من إعلانه.']]};
DLF.jonah.push(['نقض',60,'الطعن بالنقض: 60 يومًا من صدور الحكم النهائي. راجع جواز الطعن بالنقض في هذا الحكم.']);
DLF.crim=[['استئناف جناية',40,'استئناف حكم محكمة جنايات أول درجة الحضوري: 40 يومًا من صدور الحكم (م 419 مكررًا/4). الحكم الغيابي له إجراءات مختلفة، راجعها ولا تعتمد على هذا الحساب.'],
...DLF.jonah.slice(0,3).map(x=>[x[0]+' (جنحة)',x[1],x[2]]),['نقض',60,'الطعن بالنقض: 60 يومًا من صدور الحكم النهائي.']];
const DLS={civil:['استئناف','نقض'],jonah:['معارضة','استئناف','معارضة استئنافية','نقض'],crim:['معارضة','استئناف','معارضة استئنافية','نقض']};
const dlFam=k=>{const t=String(k.type||'');return /جنح/.test(t)?'jonah':/جناي|جنائي/.test(t)?'crim':/إداري|مجلس الدولة/.test(t)?'other':'civil'};
const dlList=k=>{const f=dlFam(k);return f=='other'?DLT:DLF[f]};
const dlStageOf=x=>{const t=String(x.type||'');return /معارضة استئنافية/.test(t)?'معارضة استئنافية':/^معارضة|معارضة في/.test(t)?'معارضة':/^استئناف|استئناف/.test(t)?'استئناف':/نقض/.test(t)?'نقض':''};
const dlBadge=x=>{if(x.done)return badge('تم الإجراء');const n=dayDiff(x.end),th=(+x.days||0)<=15?3:7;return n<0?`<span class="badge x">منقضية منذ ${-n} يوم</span>`:n==0?'<span class="badge x">تنتهي اليوم</span>':n<=th?`<span class="badge w">تقترب من الانتهاء · باقٍ ${n} يوم</span>`:`<span class="badge">سارية · باقٍ ${n} يوم</span>`};
function dlStages(k){const L=DLS[dlFam(k)];if(!L)return '';const a=k.dl||[];
return '<div class="kv" style="margin-bottom:10px">'+L.map(st=>{const xs=a.filter(x=>dlStageOf(x)==st).sort((u,v)=>u.end>v.end?1:u.end<v.end?-1:0),x=xs.filter(y=>!y.done).slice(-1)[0]||xs.slice(-1)[0];
return `<div><span>مرحلة: ${esc(st)}</span><b>${x?esc(x.end):'—'}</b><i>${x?dlBadge(x):'لم يُحسب ميعاد'}</i><button type="button" class="btn o s" style="margin-top:4px" onclick="dlForm('${k.id}',null,undefined,'${esc(st)}')">+ حساب ميعاد</button></div>`}).join('')+'</div>'}
const dlAll=()=>S.cases.flatMap(k=>(k.dl||[]).map(x=>Object.assign({k},x)));
const dlSoon=n=>dlAll().filter(x=>!x.done&&dayDiff(x.end)<=n).sort((a,b)=>a.end>b.end?1:a.end<b.end?-1:0);
const dlOn=ds=>dlAll().filter(x=>!x.done&&x.end==ds);
function dlCard(k){const a=(k.dl||[]).slice().sort((x,y)=>x.end>y.end?1:x.end<y.end?-1:0);
return `<div class="card"><h3>⏰ المواعيد القانونية والطعون <button class="btn s" onclick="dlForm('${k.id}')">+</button></h3>${dlStages(k)}${tbl(['الميعاد','من تاريخ','ينتهي في','الحالة',''],a.map(x=>`<tr><td>${esc(x.type)}${x.note?`<br><small style="color:var(--mu)">${esc(x.note)}</small>`:''}</td><td>${esc(x.start)}<br><small>${x.days} يوم</small></td><td><b>${esc(x.end)}</b><br><small>${esc(wd(x.end))}</small></td><td>${dlBadge(x)}</td><td><div class="act">${x.done?'':`<button class="btn s" onclick="dlDone('${k.id}','${x.id}')">تم</button>`}<button class="btn o s" onclick="dlForm('${k.id}','${x.id}')">تعديل</button><button class="btn r s" onclick="dlDel('${k.id}','${x.id}')">×</button></div></td></tr>`))}<p style="color:var(--mu);font-size:12.5px;margin:8px 0 0">المواعيد إرشادية ويراجعها المحامي: الحكم الغيابي يبدأ ميعاده غالبًا من الإعلان لا من صدور الحكم، ولا يُحسب يوم البداية. إن وافق آخر يوم الجمعة أو عطلة رسمية امتد لأول يوم عمل (السبت يوم عمل). الأعياد المتغيرة تُضاف يدويًا من نافذة الميعاد، والأسلم تقديم الإجراء قبل آخر يوم.</p></div>`}
function dlDashCard(){const a=dlSoon(15);if(!a.length)return '';return `<div class="card al"><h3>⏰ مواعيد قانونية قريبة <span class="cnt">${a.length}</span></h3>${tbl(['القضية','الميعاد','ينتهي في',''],a.slice(0,8).map(x=>`<tr class="k" onclick="go('case:${x.k.id}')"><td>${esc(cs(x.k.id))}<br><small style="color:var(--mu)">${esc(cl(x.k.client))}</small></td><td>${esc(x.type)}</td><td>${esc(x.end)}<br>${dlBadge(x)}</td><td onclick="event.stopPropagation()"><button class="btn s" onclick="dlDone('${x.k.id}','${x.id}')">تم</button></td></tr>`))}</div>`}
function dlForm(cid,id,st0,stg){const k=S.cases.find(x=>x.id==cid);if(!k)return;const ex=id?(k.dl||[]).find(x=>x.id==id):null,CU=DLT[DLT.length-1][0];
const L=dlList(k).filter(x=>x[0]!=CU).map(x=>[x[0],x[1],x[2]||'']);
if(ex&&!L.some(x=>x[0]==ex.type)){const lg=DLT.find(x=>x[0]==ex.type);if(lg)L.push([lg[0],lg[1],''])}
L.push([CU,0,'']);
const pre=(stg&&L.find(x=>x[0]==stg))||L[0];
const r=ex||{id:uid(),type:pre[0],start:st0||today,days:pre[1],note:'',done:false},std=L.some(x=>x[0]==r.type),sel=std?r.type:CU;
const m=modal(`<h3>${ex?'تعديل':'إضافة'} ميعاد قانوني – ${esc(cs(cid))}</h3><div class="ffg"><div class="fld w2"><label>نوع الميعاد / مرحلة الطعن</label><select id="dl1">${L.map(([l,n])=>`<option value="${esc(l)}" ${sel==l?'selected':''}>${esc(l)}${n?' – '+n+' يومًا':''}</option>`).join('')}</select></div><div class="fld w2" id="dlhw"><div class="note" id="dlh" style="margin:0"></div></div><div class="fld w2" id="dlcw"><label>اسم الميعاد</label><input id="dl2" value="${esc(std?'':r.type)}"></div><div class="fld"><label>يبدأ من (تاريخ الحكم أو الإعلان) *</label><input type="date" id="dl3" value="${esc(r.start)}"></div><div class="fld"><label>عدد الأيام *</label><input type="number" id="dl4" min="1" value="${r.days}"></div><div class="fld w2"><label>ملاحظات</label><input id="dl5" value="${esc(r.note||'')}"></div><details class="fld w2"><summary>عطلات رسمية إضافية (الأعياد وما تعلنه الحكومة)</summary><textarea id="dl6" rows="3" dir="ltr" placeholder="2027-03-10">${esc(CFG.dl.hol)}</textarea><small>تاريخ في كل سطر. ضع - قبل التاريخ إذا رُحّلت العطلة وصار يوم عمل.</small></details></div><div class="sum" id="dlp"></div><div class="bar fbar"><button class="btn" id="dlok">حفظ</button><button class="btn o" id="dlx">إلغاء</button></div>`);
const g=i=>m.querySelector(i);
const upd=()=>{g('#dlcw').style.display=g('#dl1').value==CU?'':'none';const pr=L.find(x=>x[0]==g('#dl1').value);g('#dlh').textContent=pr&&pr[2]?pr[2]:'';g('#dlhw').style.display=pr&&pr[2]?'':'none';const st=g('#dl3').value,n=+g('#dl4').value;
if(!st||!(n>0)){g('#dlp').textContent='أدخل تاريخ البداية وعدد الأيام';return}
const a=dlAdj(st,n,g('#dl6').value),e=a.end,df=dayDiff(e);
g('#dlp').innerHTML='آخر يوم للإجراء: <b>'+esc(fmtD(e))+'</b> · '+(df<0?'منقضٍ منذ '+(-df)+' يوم':df==0?'ينتهي اليوم':'باقٍ '+df+' يوم')+(a.skip.length?'<br><small>انتهت المدة '+esc(fmtD(a.raw))+' وهو عطلة، فامتد الميعاد. تأكد من إعلان العطلة، والأسلم التقديم قبلها.</small>':'')};
g('#dl1').onchange=()=>{const pr=L.find(x=>x[0]==g('#dl1').value);if(pr&&pr[1])g('#dl4').value=pr[1];upd()};
['#dl3','#dl4','#dl6'].forEach(i=>g(i).oninput=upd);upd();
g('#dlx').onclick=()=>m.remove();
g('#dlok').onclick=()=>{const t=g('#dl1').value,nm=t==CU?(g('#dl2').value||'').trim():t,st=g('#dl3').value,n=Math.round(+g('#dl4').value);
if(!st||!(n>0)){alert('أدخل تاريخ البداية وعدد الأيام.');return}if(!nm){alert('اكتب اسم الميعاد.');return}
const hol=g('#dl6').value.trim();if(hol!==CFG.dl.hol){CFG.dl.hol=hol;cfgSave(CFG).catch(e=>status('تعذّر حفظ العطلات: '+(e.message||e),1))}
r.type=nm;r.start=st;r.days=n;r.end=dlEnd(st,n);r.note=(g('#dl5').value||'').trim();
if(!k.dl)k.dl=[];if(!ex)k.dl.push(r);
k.timeline.push({t:today,x:(ex?'تعديل ميعاد: ':'إضافة ميعاد: ')+nm+' – ينتهي '+r.end});
save();m.remove();render()}
return m}
async function dlDone(cid,id){const k=S.cases.find(x=>x.id==cid),x=k&&(k.dl||[]).find(y=>y.id==id);if(!x||!await kbC('تأكيد: تم اتخاذ الإجراء المطلوب في هذا الميعاد ('+x.type+')؟'))return;x.done=true;k.timeline.push({t:today,x:'تم الإجراء في ميعاد: '+x.type});save();render()}
async function dlDel(cid,id){const k=S.cases.find(x=>x.id==cid);if(!k||!await kbC('حذف هذا الميعاد؟'))return;k.dl=(k.dl||[]).filter(x=>x.id!=id);save();render()}
function dlTick(){if(!ready)return;const a=dlSoon(3).concat(instSoon(1),docSoon(3));if(!a.length)return;const key='kb_dl_'+today;let seen=null;try{seen=localStorage.getItem(key)}catch(e){}if(seen)return;try{localStorage.setItem(key,'1')}catch(e){}
if(typeof Notification!='undefined'&&Notification.permission=='granted')try{new Notification('مواعيد وأقساط قريبة',{body:a.length+' ميعاد قانوني أو قسط أو توكيل قريب الانتهاء. افتح التطبيق.'})}catch(e){}}
setInterval(dlTick,60000);
let trashRows=null,trashErr='',trashBusy=false;
const T2K={clients:'clients',cases:'cases',sessions:'sessions',tasks:'tasks',payments:'pays',expenses:'exps'};
const T2L={clients:'عميل',cases:'قضية',sessions:'جلسة',tasks:'مهمة',payments:'تحصيل',expenses:'مصروف'};
async function trashLoad(){if(trashBusy||!sb)return;trashBusy=true;trashErr='';try{const {data,error}=await sb.from('audit_log').select('id,at,table_name,row_id,old_data').eq('action','DELETE').in('table_name',Object.keys(T2K)).order('id',{ascending:false}).limit(300);if(error)throw error;trashRows=data}catch(e){trashErr=e.message||String(e);trashRows=[]}trashBusy=false;if(page=='trash')render()}
const trLabel=(t,x)=>{x=x||{};return t=='clients'?x.name:t=='cases'?(x.no+'/'+x.year+' – '+(x.subject||'')):t=='sessions'?(x.date+' – '+(x.req||'جلسة')+' ('+cs(x.caseId)+')'):t=='tasks'?x.title:t=='payments'?(x.date+' – '+mt(x.amt)+' ('+cs(x.caseId)+')'):(x.date+' – '+mt(x.amt)+(x.notes?' – '+x.notes:''))};
P.trash=function(){if(trashRows===null)trashLoad();
const rows=(trashRows||[]).filter(r=>r.old_data&&r.old_data.data&&T2K[r.table_name]);
return head('سلة المحذوفات','',`<button class="btn o" onclick="trashRows=null;render()">↻ تحديث</button>`)+`<div class="note">تعرض آخر 300 عملية حذف مسجّلة في القاعدة. استعادة قضية تعيد معها جلساتها وتحصيلاتها ومصروفاتها التي حُذفت في نفس اللحظة.</div>`+(trashErr?`<div class="note" style="color:var(--red)">تعذّر تحميل السلة: ${esc(trashErr)}</div>`:'')+(trashRows===null?'<p>جارٍ التحميل…</p>':tbl(['وقت الحذف','النوع','البيان',''],rows.map(r=>{const ex=S[T2K[r.table_name]].some(x=>x.id==r.row_id);return `<tr><td>${esc(new Date(r.at).toLocaleString('ar-EG'))}</td><td>${T2L[r.table_name]}</td><td>${esc(trLabel(r.table_name,r.old_data.data))}</td><td>${ex?badge('موجود حاليًا'):`<button class="btn s" onclick="trashRestore(${r.id})">استعادة</button>`}</td></tr>`})))};
async function trashRestore(id){const r=(trashRows||[]).find(x=>x.id==id);if(!r)return;const list=[r];
if(r.table_name=='cases'){const t0=new Date(r.at).getTime();trashRows.forEach(x=>{const d=x.old_data&&x.old_data.data;if(x!==r&&['sessions','payments','expenses'].includes(x.table_name)&&d&&d.caseId==r.row_id&&Math.abs(new Date(x.at).getTime()-t0)<60000)list.push(x)})}
const n=list.filter(x=>!S[T2K[x.table_name]].some(y=>y.id==x.row_id));if(!n.length)return;
const miss=n.find(x=>['sessions','payments','expenses'].includes(x.table_name)&&x.old_data.data.caseId&&!S.cases.some(c=>c.id==x.old_data.data.caseId)&&!n.some(y=>y.table_name=='cases'&&y.row_id==x.old_data.data.caseId));
if(miss){alert('القضية المرتبطة بهذا السجل غير موجودة. استعد القضية أولًا.');return}
if(!await kbC('استعادة '+n.length+' سجل'+(n.length>1?' (القضية مع ما حُذف معها)':'')+'؟'))return;
n.forEach(x=>S[T2K[x.table_name]].push(x.old_data.data));save();render();status('تمت الاستعادة ✓')}
function alertCard(){const t=tom();if(!t.length)return '';return alertsOn()?`<div class="card al"><h3>🔔 تنبيه: جلسات الغد (${t.length})</h3>${tbl(SH,sessRows(t))}</div>`:`<div class="note">لديك ${t.length} جلسة غدًا. يظهر تنبيه التذكير تلقائيًا الساعة ${hourLabel()}، ويمكنك فتح <a href="#" onclick="go('alerts');return false">صفحة التنبيهات</a> لإرسال التذكير الآن.</div>`}
function remCard(){const np=typeof Notification=='undefined'?'غير مدعومة في هذا المتصفح':Notification.permission=='granted'?'مفعّلة':Notification.permission=='denied'?'محظورة من إعدادات المتصفح':'غير مفعّلة';
return `<div class="card"><h3>تنبيه تذكير الجلسات</h3><label style="font-size:13px;color:var(--mu)">ساعة التنبيه قبل الجلسة بيوم (بتوقيت هذا الجهاز)</label><select onchange="setRH(this.value)" style="max-width:200px">${[...Array(24).keys()].map(h=>`<option value="${h}" ${h==rhGet()?'selected':''}>${h%12||12}:00 ${h>=12?'م':'ص'}</option>`).join('')}</select><p style="color:var(--mu);font-size:13px">إشعارات المتصفح: ${np}. <button class="btn o s" onclick="askNotif()">تفعيل الإشعارات</button><br>هذه ساعة التنبيه داخل التطبيق. أما إشعارات الهاتف الخارجية فتُفعَّل من الإعدادات (التنبيهات وواتساب) وتصل 7 مساءً و9 صباحًا حتى والبرنامج مقفول.</p></div>`}
function setRH(v){CFG.rem.hour=+v;cfgSave(CFG).then(render).catch(e=>status('تعذّر الحفظ: '+(e.message||e),1))}
function askNotif(){if(typeof Notification=='undefined')return;Notification.requestPermission().then(()=>render())}

/* ===== إشعارات الهاتف الخارجية (Web Push): جلسات ومهام، 7م قبلها بيوم و9ص يومها ===== */
var kbPushOn=false;
function kbHashRoute(){
  if(!ready)return;
  const h=decodeURIComponent(location.hash||'');
  if(h=='#alerts'&&page!='alerts')go('alerts');
  else if(h.startsWith('#case:')){const id=h.slice(6);if(id&&page!='case:'+id)go('case:'+id)}
  else if(h=='#tasks:due'&&!(page=='tasks'&&flt=='due'))go('tasks','due');
}
function kbHashAlerts(){kbHashRoute()}
window.addEventListener('hashchange',kbHashRoute);
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
  if(!e.data)return;
  if(e.data.type=='kb-open-url'&&e.data.hash){location.hash=e.data.hash;kbHashRoute()}
  else if(e.data.type=='kb-open-alerts'){if(ready)go('alerts');else location.hash='alerts'}
});
const kbPushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&typeof Notification!='undefined';
async function kbPushCall(action,extra,needAuth){
  const h={'content-type':'application/json',apikey:KB_CONFIG.key};
  if(needAuth){const r=await sb.auth.getSession();const t=r.data&&r.data.session&&r.data.session.access_token;if(!t)throw new Error('سجّل الدخول أولًا');h.authorization='Bearer '+t}
  const res=await fetch(KB_CONFIG.url+'/functions/v1/push-reminders',{method:'POST',headers:h,body:JSON.stringify(Object.assign({action},extra||{}))});
  let out=null;try{out=await res.json()}catch(e){}
  if(!res.ok||!out||out.ok===false)throw new Error((out&&out.error)||('خطأ '+res.status));
  return out;
}
function kbB64uToBytes(str){const pad='='.repeat((4-str.length%4)%4);const bin=atob((str+pad).replace(/-/g,'+').replace(/_/g,'/'));const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
async function kbPushSub(){if(!kbPushSupported())return null;const reg=await navigator.serviceWorker.ready;return reg.pushManager.getSubscription()}
async function kbPushRefresh(quiet){
  let txt;
  try{
    if(!kbPushSupported())txt='غير مدعومة في هذا المتصفح (جرّب تثبيت التطبيق من Chrome)';
    else if(Notification.permission=='denied')txt='محظورة من إعدادات المتصفح — اسمح بها من إعدادات الموقع ثم فعّلها هنا';
    else{const sub=await kbPushSub();kbPushOn=!!sub&&Notification.permission=='granted';
      txt=kbPushOn?'مفعّلة على هذا الجهاز ✓':'غير مفعّلة على هذا الجهاز بعد'}
  }catch(e){txt='تعذّر فحص الحالة'}
  const el=document.getElementById('pushSt');if(el)el.textContent='الحالة: '+txt;
  return txt;
}
async function kbPushEnable(){
  try{
    if(!kbPushSupported()){status('إشعارات الهاتف غير مدعومة في هذا المتصفح',1);return}
    status('جارٍ تفعيل إشعارات هذا الجهاز…');
    const perm=await Notification.requestPermission();
    if(perm!='granted'){status('لم يُسمح بالإشعارات. اسمح بها من إعدادات الموقع في المتصفح ثم أعد المحاولة',1);kbPushRefresh();return}
    const reg=await navigator.serviceWorker.ready;
    const pk=await kbPushCall('public-key');
    const keyBytes=kbB64uToBytes(pk.publicKey);
    let sub=await reg.pushManager.getSubscription();
    if(sub){const cur=sub.options&&sub.options.applicationServerKey;
      const same=cur&&new Uint8Array(cur).length==keyBytes.length&&new Uint8Array(cur).every((b,i)=>b==keyBytes[i]);
      if(!same){await sub.unsubscribe();sub=null}}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes});
    await kbPushCall('subscribe',{subscription:sub.toJSON(),userAgent:navigator.userAgent},true);
    kbPushOn=true;status('تم تفعيل إشعارات هذا الجهاز ✓');kbPushRefresh();
  }catch(e){status('تعذّر التفعيل: '+(e.message||e),1);kbPushRefresh()}
}
async function kbPushTest(){
  try{
    const sub=await kbPushSub();
    if(!sub||Notification.permission!='granted'){status('فعّل إشعارات هذا الجهاز أولًا',1);return}
    status('جارٍ إرسال إشعار تجريبي…');
    await kbPushCall('test',{endpoint:sub.endpoint},true);
    status('أُرسل الإشعار التجريبي — تأكد من وصوله على الهاتف');
  }catch(e){status('تعذّر الإرسال التجريبي: '+(e.message||e),1)}
}
function alignNums(){document.querySelectorAll('#main table').forEach(t=>{if(!t.tHead||!t.tBodies[0])return;const hc=t.tHead.rows[0].cells.length,rows=[...t.tBodies[0].rows].filter(r=>r.cells.length==hc);if(!rows.length)return;[...t.tHead.rows[0].cells].forEach((th,i)=>{if(rows.every(r=>{const c=r.cells[i],m=c.querySelector(':scope>.m');return m&&c.textContent.trim()==m.textContent.trim()})){th.classList.add('nm');rows.forEach(r=>r.cells[i].classList.add('nm'))}})})}
function tick(){const t=d(0);if(t!==today){today=t;render();return}
if(alertsOn()&&tom().length){const key='kb_al_'+t;let seen=null;try{seen=localStorage.getItem(key)}catch(e){}
if(!seen){try{localStorage.setItem(key,'1')}catch(e){}
if(!kbPushOn&&typeof Notification!='undefined'&&Notification.permission=='granted')try{new Notification('تذكير جلسات الغد',{body:'لديك '+tom().length+' جلسة غدًا. افتح التطبيق لإرسال التذكيرات.'})}catch(e){}
if(page=='dash'||page=='alerts')render();else nav()}}}
setInterval(()=>{tick();tickAdm()},30000);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(!document.fonts.check('700 16px Cairo')||!document.fonts.check('500 16px "IBM Plex Sans Arabic"')){console.warn('Arabic fonts not loaded');if(typeof status=='function')status('تعذّر تحميل الخطوط العربية، سيظهر خط النظام',1)}});
function receipt(id){const p=S.pays.find(x=>x.id==id);if(!p)return;if(stampRno(p)){save();busy.then(()=>window.kbReceipt(id));return}window.kbReceipt(id)}
function restore(){try{bkApply(JSON.parse(document.getElementById('bk').value))}catch(e){alert('النص غير صالح')}}
/* ---- بحث شامل ---- */
const nz=s=>String(s==null?'':s).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();
let gsHits=[],gsSel=-1;
function gsFind(v){const ts=nz(v).split(/\s+/).filter(Boolean);if(!ts.length)return [];const hit=h=>{const n=nz(h);return ts.every(t=>n.includes(t))};
const cli=S.clients.filter(c=>hit([c.name,c.phone,c.phone2,c.nid,c.email,c.addr].join(' '))).slice(0,6).map(c=>({g:'العملاء',t:c.name,s:[c.phone,S.cases.filter(k=>k.client==c.id).length+' قضية'].filter(Boolean).join(' · '),go:'client:'+c.id}));
const cas=S.cases.filter(k=>hit([k.no+'/'+k.year,k.no,k.year,k.subject,k.opp,k.court,k.circuit,k.type,k.lawyer,cl(k.client)].join(' '))).slice(0,8).map(k=>({g:'القضايا',t:k.no+'/'+k.year+' – '+(k.subject||''),s:[cl(k.client),k.opp?'ضد '+k.opp:'',k.court,k.circuit].filter(Boolean).join(' · '),b:k.status,go:'case:'+k.id}));
const ses=S.sessions.filter(x=>hit([x.date,x.req,x.docs,x.result].join(' '))).sort((a,b)=>a.date<b.date?1:-1).slice(0,5).map(x=>({g:'الجلسات',t:x.date+' – '+(x.req||'جلسة'),s:cs(x.caseId)+' · '+cl((S.cases.find(k=>k.id==x.caseId)||{}).client),go:'case:'+x.caseId}));
return [...cli,...cas,...ses]}
/* آخر ما فُتح من البحث الشامل: يُحفظ على هذا الجهاز فقط (معرّفات فقط،
   والعرض يُبنى من البيانات الحالية فلا تظهر بيانات قديمة أو محذوفة) */
const GS_RECENT_KEY='kb_gs_recent';
function gsRecentPush(list,go){return [go,...(Array.isArray(list)?list:[]).filter(x=>x!==go)].slice(0,5)}
function gsRecentSave(go){try{const cur=JSON.parse(localStorage.getItem(GS_RECENT_KEY)||'[]');localStorage.setItem(GS_RECENT_KEY,JSON.stringify(gsRecentPush(cur,go)))}catch(e){}}
function gsRecentItems(){let list=[];try{list=JSON.parse(localStorage.getItem(GS_RECENT_KEY)||'[]')}catch(e){}
if(!Array.isArray(list))list=[];
const items=[],keep=[];
for(const go of list.slice(0,5)){const m=/^(case|client):(.+)$/.exec(String(go));if(!m)continue;
if(m[1]=='case'){const k=S.cases.find(x=>x.id==m[2]);if(!k)continue;keep.push(go);
items.push({g:'آخر ما فتحته من البحث',t:k.no+'/'+k.year+' – '+(k.subject||''),s:[cl(k.client),k.opp?'ضد '+k.opp:'',k.court,k.circuit].filter(Boolean).join(' · '),b:k.status,go})}
else{const c=S.clients.find(x=>x.id==m[2]);if(!c)continue;keep.push(go);
items.push({g:'آخر ما فتحته من البحث',t:c.name,s:[c.phone,S.cases.filter(k=>k.client==c.id).length+' قضية'].filter(Boolean).join(' · '),go})}}
if(keep.length!==list.length){try{localStorage.setItem(GS_RECENT_KEY,JSON.stringify(keep))}catch(e){}}
return items}
function gsShow(){const box=document.getElementById('gsr'),v=document.getElementById('gs').value.trim();
const recent=!v;gsHits=recent?gsRecentItems():gsFind(v);
if(recent&&!gsHits.length){box.innerHTML='<div class="gse">لا يوجد آخر مفتوح بعد — افتح أي قضية أو موكل وسيظهر هنا عند الضغط على البحث</div>';box.style.display='block';return}
gsSel=gsHits.length?0:-1;let h='',g='';
if(!gsHits.length)h='<div class="gse">لا توجد نتائج مطابقة</div>';
gsHits.forEach((r,i)=>{if(r.g!=g){g=r.g;h+=`<h5>${g}</h5>`}h+=`<div class="gsx${i==gsSel?' on':''}" data-i="${i}"><div><b>${esc(r.t)}</b><small>${esc(r.s)}</small></div>${r.b?badge(r.b):''}</div>`});
if(recent)h+='<div class="gsclear" data-clear="1">مسح الأخير</div>';
box.innerHTML=h;box.style.display='block'}
function gsGo(i){const r=gsHits[i];if(!r)return;const inp=document.getElementById('gs');inp.value='';inp.blur();document.getElementById('gsr').style.display='none';gsHits=[];if(/^(case|client):/.test(r.go))gsRecentSave(r.go);go(r.go)}
function gsMove(n){if(!gsHits.length)return;gsSel=(gsSel+n+gsHits.length)%gsHits.length;document.querySelectorAll('#gsr .gsx').forEach(e=>e.classList.toggle('on',+e.dataset.i==gsSel));const e=document.querySelector('#gsr .gsx.on');if(e)e.scrollIntoView({block:'nearest'})}
(function(){const inp=document.getElementById('gs'),box=document.getElementById('gsr');
inp.addEventListener('input',gsShow);inp.addEventListener('focus',gsShow);inp.addEventListener('click',gsShow);
inp.addEventListener('keydown',e=>{if(e.key=='ArrowDown'){e.preventDefault();gsMove(1)}else if(e.key=='ArrowUp'){e.preventDefault();gsMove(-1)}else if(e.key=='Enter'){e.preventDefault();gsGo(gsSel)}else if(e.key=='Escape'){box.style.display='none';inp.blur()}});
box.addEventListener('click',e=>{if(e.target.closest('.gsclear')){try{localStorage.removeItem(GS_RECENT_KEY)}catch(err){}gsHits=[];box.style.display='none';inp.focus();return}const x=e.target.closest('.gsx');if(x)gsGo(+x.dataset.i)});
document.addEventListener('click',e=>{if(!e.target.closest('#gsi'))box.style.display='none'});
document.addEventListener('keydown',e=>{if(e.key=='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&!document.querySelector('.modal')){e.preventDefault();inp.focus()}})})();
/* ---- إملاء صوتي ---- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let mic={rec:null,el:null,btn:null,on:false,base:'',fin:''};
function micUI(on){document.querySelectorAll('.mic').forEach(b=>{b.classList.remove('on');b.textContent='🎤 إملاء'});if(on&&mic.btn){mic.btn.classList.add('on');mic.btn.textContent='⏹ إيقاف الاستماع'}let bar=document.getElementById('micbar');if(on){if(!bar){bar=document.createElement('div');bar.id='micbar';bar.innerHTML='<span>🔴 جارٍ الاستماع… تحدّث الآن (الكتابة اليدوية متاحة)</span><button type="button" onclick="micStop()">⏹ إيقاف</button>';document.body.appendChild(bar)}bar.style.display='flex'}else if(bar)bar.style.display='none'}
function micStop(){mic.on=false;try{mic.rec&&mic.rec.stop()}catch(e){}micUI(false)}
function micToggle(btn,el){if(!SR){alert('المتصفح الحالي لا يدعم الإملاء الصوتي. استخدم Google Chrome أو Microsoft Edge أو Safari.');return}
if(mic.on&&mic.el===el){micStop();return}if(mic.on)micStop();
const r=new SR();r.lang='ar-EG';r.continuous=true;r.interimResults=true;mic={rec:r,el,btn,on:true,base:el.value,fin:''};
const sep=()=>mic.base&&!/\s$/.test(mic.base)?' ':'';
r.onresult=e=>{if(!el.isConnected){micStop();return}let it='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)mic.fin+=(mic.fin?' ':'')+t.trim();else it+=t}
const txt=[mic.fin,it].filter(Boolean).join(' ');el.value=txt?mic.base+sep()+txt:mic.base;el.dispatchEvent(new Event('input',{bubbles:true}))};
r.onerror=e=>{const c=e.error;if(c=='not-allowed'||c=='service-not-allowed'){micStop();alert('لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات الموقع في المتصفح ثم أعد المحاولة.')}else if(c=='audio-capture'){micStop();alert('لا يوجد ميكروفون متصل بالجهاز.')}else if(c=='network'){micStop();alert('الإملاء الصوتي يحتاج اتصالًا بالإنترنت.')}};
r.onend=()=>{if(mic.on&&mic.rec===r&&el.isConnected){mic.base=el.value;mic.fin='';try{r.start()}catch(e){micStop()}}else if(mic.rec===r)micUI(false)};
try{r.start()}catch(e){micStop();return}micUI(true);status('🔴 جارٍ الاستماع… تحدّث الآن')}
function micAttach(root){if(root.id==='kbtOv')return;root.querySelectorAll('textarea:not(#wt),input[name=req],input[name=docs],input[name=fs_req],input[name=fs_docs],input[name=name],input[name=addr],input[name=subject],input[name=opp],input[name=court],input[name=circuit],input[name=role],input[name=lawyer],input[name=title],#r4,#ax,#es2,#es3,#es7').forEach(el=>{if(el.dataset.mic)return;el.dataset.mic='1';
const b=document.createElement('button');b.type='button';b.className='mic';b.textContent='🎤 إملاء';b.title='إملاء صوتي: اضغط للبدء، واضغط مرة أخرى للإيقاف';b.onclick=()=>micToggle(b,el);
const lb=el.previousElementSibling,row=document.createElement('div');row.className='lrow';if(lb&&lb.tagName=='LABEL'){lb.replaceWith(row);row.append(lb,b)}else{el.before(row);row.append(b)}})}
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType==1&&n.classList.contains('modal'))micAttach(n)}));if(mic.on&&mic.el&&!mic.el.isConnected)micStop()}).observe(document.body,{childList:true});
function bkState(){const b=document.getElementById('backBtn');if(b)b.disabled=!(navStack.length||page!=='dash')}
function render(keep){if(!ready){const m0=document.getElementById('main');m0.innerHTML=loadFail?`<div class="note" style="color:var(--red)">تعذّر تحميل البيانات من القاعدة: ${esc(loadFail)}<br>أُوقف الحفظ والعرض حمايةً لبياناتك، ولم يُحذف أي شيء.<div class="bar" style="margin-top:10px"><button class="btn" onclick="start()">إعادة المحاولة</button></div></div>`:'';return}pendSweep();nav();bkState();const[p,id]=page.split(':');const html=P[p](id);const mn=document.getElementById('main');
if(keep){const a=document.activeElement,pos=a&&a.selectionStart;mn.innerHTML=html;const i=mn.querySelector('.srch');if(i){i.focus();i.setSelectionRange(pos,pos)}}else mn.innerHTML=html;alignNums()}
render();
/* حماية النوافذ ذات البيانات غير المحفوظة + Escape (نافذة «نماذج» تتولى إغلاقها بنفسها) */
(function(){const mark=e=>{const m=e.target.closest&&e.target.closest('.modal');if(m&&m.id!=='kbtOv'&&e.target.matches('input,textarea,select'))m.dataset.dirty='1'};
document.addEventListener('input',mark,true);document.addEventListener('change',mark,true);
const guard=e=>{const t=e.target;if(t.classList&&t.classList.contains('modal')&&t.id!=='kbtOv'&&t.dataset.dirty==='1'){e.stopImmediatePropagation();e.preventDefault();if(e.type==='click')kbC(CONF).then(ok=>{if(ok){t.dataset.dirty='0';t.remove()}})}};
document.addEventListener('click',guard,true);document.addEventListener('mousedown',guard,true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const ms=document.querySelectorAll('.modal');if(ms.length){const m=ms[ms.length-1];if(m.id==='kbtOv')return;e.stopImmediatePropagation();if(m.dataset.dirty==='1'){kbC(CONF).then(ok=>{if(ok)m.remove()});return}m.remove();return}closeSide()})})();
(async()=>{if(KB_CONFIG.url.startsWith('YOUR')){loginUI('لم تُضبط إعدادات Supabase بعد. افتح الملف وضع الرابط والمفتاح العام في KB_CONFIG (راجع README).');return}
let ses=null,gerr=null;
try{sb=supabase.createClient(KB_CONFIG.url,KB_CONFIG.key)}catch(e){gerr=e}
/* فتح فوري من النسخة المحفوظة ثم التحديث في الخلفية */
if(hasStoredSession()){const rec=await kbCacheGet();if(rec&&rec.S){startOffline(rec);kbReconnect();return}}
try{const r=await sb.auth.getSession();ses=r.data&&r.data.session;gerr=r.error}catch(e){gerr=e}
if(ses){start();return}
if((gerr||!navigator.onLine||!sb)&&hasStoredSession()){const rec=await kbCacheGet();if(rec&&rec.S){startOffline(rec);return}}
loginUI()})();

(function(){
'use strict';
const OFFICE=new Proxy({},{get:(_,k)=>{const o=(window.kbCfg&&window.kbCfg().office)||{};return o[k]!=null?o[k]:''}});
const LAW=()=>((window.kbCfg&&window.kbCfg().ses.lawyer)||'كرم البربري');
/* esc: يُستخدم التعريف العام */
const nl2br=s=>esc(s).replace(/\n/g,'<br>');
const blank=s=>esc(s)||'…………';
const todayIso=()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const arDate=d=>new Date(d?d+'T00:00':Date.now()).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const numFmt=n=>Number(n||0).toLocaleString('ar-EG');
const splitLines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);

const ONES=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
const TENS=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
const HUND=['','مائة','مائتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
const SC=[[1e9,['مليار','ملياران','مليارات','مليارًا']],[1e6,['مليون','مليونان','ملايين','مليونًا']],[1e3,['ألف','ألفان','آلاف','ألفًا']]];

function w3(n){
  const h=Math.floor(n/100),r=n%100,a=[];
  if(h)a.push(HUND[h]);
  if(r){
    if(r<20)a.push(ONES[r]);
    else{const o=r%10,t=Math.floor(r/10);a.push(o?ONES[o]+' و'+TENS[t]:TENS[t])}
  }
  return a.join(' و');
}
function words(n){
  const out=[];
  for(const [v,f] of SC){
    const g=Math.floor(n/v);
    n=n%v;
    if(!g)continue;
    if(g===1)out.push(f[0]);
    else if(g===2)out.push(f[1]);
    else{const r=g%100;out.push(w3(g)+' '+(r>=3&&r<=10?f[2]:r>=11?f[3]:f[0]))}
  }
  if(n)out.push(w3(n));
  return out.join(' و');
}
function tafqeet(num){
  num=+num;
  if(!isFinite(num)||num<0||num>=1e12)return '';
  let p=Math.floor(num+1e-9),q=Math.round((num-p)*100);
  if(q>=100){p+=1;q=0}
  if(p===0&&q===0)return 'فقط صفر جنيه مصري لا غير';
  const parts=[];
  if(p>0){
    const r=p%100;
    const u=p===1?'جنيه مصري واحد':p===2?'جنيهان مصريان':words(p)+' '+(r>=3&&r<=10?'جنيهات مصرية':r>=11?'جنيهًا مصريًا':'جنيه مصري');
    parts.push(u);
  }
  if(q>0){
    const s=q===1?'قرش واحد':q===2?'قرشان':words(q)+' '+(q<=10?'قروش':'قرشًا');
    parts.push(s);
  }
  return 'فقط '+parts.join(' و')+' لا غير';
}

function sig(list){
  return '<div class="ksig">'+list.map(x=>Array.isArray(x)?'<div><b>'+esc(x[0])+'</b><div class="sl"></div><small class="ksigname">'+esc(x[1])+'</small></div>':'<div><b>'+esc(x)+'</b><div class="sl"></div><small>الاسم والتوقيع</small></div>').join('')+'</div>';
}
function shell(body,cls){
  const C=window.kbCfg(),p=C.print,o=C.office;
  const hd=!p.hdr?'<div style="height:'+(+p.hs||0)+'mm"></div>':(o.head?'<div class="kh"><img class="khimg" src="'+esc(o.head)+'" alt=""></div>':'<div class="kh">'+(o.logo?'<img class="klogo" src="'+esc(o.logo)+'" alt="">':'')+'<div class="kn">'+esc(OFFICE.name)+'</div><div class="kr">'+esc(OFFICE.role)+'</div><div class="kline"></div></div>');
  const ft=!p.ftr?'<div style="height:'+(+p.fsp||0)+'mm"></div>':'<div class="kf"><div class="kline"></div><div>'+esc(OFFICE.addr)+'</div><div>هاتف: '+esc(OFFICE.tel)+(o.email?' — '+esc(o.email):'')+'</div></div>';
  return '<div class="kbdoc'+(cls?' '+cls:'')+(p.tall?' kball':'')+'"><table class="kbt0"><thead><tr><td>'+hd+'</td></tr></thead><tbody><tr><td>'+body+'</td></tr></tbody><tfoot><tr><td>'+ft+'</td></tr></tfoot></table></div>';
}

const CLAUSES=[
  'الأتعاب المتفق عليها هي أتعاب محاماة فقط، ولا تشمل الرسوم القضائية ولا مصاريف الإعلان ولا أتعاب الخبراء ولا أي مصروفات أخرى.',
  'يتحمل الطرف الأول المصاريف والرسوم اللازمة لإنجاز العمل ويسددها عند طلبها، وتُقيَّد في حساب مستقل ولا تُعدّ من الأتعاب.',
  'يلتزم الطرف الثاني ببذل العناية اللازمة في مباشرة العمل المتفق عليه، ولا يضمن نتيجته.',
  'يلتزم الطرف الأول بموافاة الطرف الثاني بالمستندات والمعلومات اللازمة وبحضور ما يُطلب منه من إجراءات.',
  'لا يُعتد بأي تعديل على هذا الاتفاق إلا إذا كان مكتوبًا وموقعًا من الطرفين.',
  'تُحال أي منازعة ناشئة عن هذا الاتفاق إلى الجهة القضائية المختصة وفقًا للقانون.',
  'حُرر هذا الاتفاق من نسختين، بيد كل طرف نسخة للعمل بموجبها.'
].join('\n');

const T={
  fee:{
    title:'عقد أتعاب محاماة',
    icon:'📜',
    desc:'اتفاق أتعاب مع تفقيط المبلغ وبنود المصاريف وتوقيع الطرفين',
    fields:[
      {k:'date',l:'تاريخ العقد',t:'date'},
      {k:'cn',l:'اسم الموكل (الطرف الأول)',t:'text'},
      {k:'cid',l:'الرقم القومي',t:'text'},
      {k:'caddr',l:'عنوان الموكل',t:'text'},
      {k:'cph',l:'هاتف الموكل',t:'text'},
      {k:'cref',l:'القضية (رقم/سنة/محكمة) إن وُجدت',t:'text'},
      {k:'subj',l:'موضوع الاتفاق',t:'text'},
      {k:'fee',l:'إجمالي الأتعاب بالأرقام (ج.م)',t:'number',taf:1},
      {k:'pm',l:'طريقة السداد',t:'select',o:['دفعة واحدة عند التوقيع','على دفعتين','على أقساط شهرية','حسب مراحل القضية','أخرى (تُحدد في التفاصيل)']},
      {k:'pd',l:'تفاصيل السداد (قيمة الدفعات ومواعيدها)',t:'area'},
      {k:'cl',l:'بنود المصاريف والأحكام العامة (بند في كل سطر)',t:'area',def:()=>((window.kbCfg&&window.kbCfg().print.clauses)||CLAUSES),rows:8}
    ],
    fill(k,c,v){
      v.cn=c.name||v.cn;v.cid=c.nid||'';v.caddr=c.addr||'';v.cph=c.phone||'';
      v.cref='قضية رقم '+k.no+'/'+k.year+(k.court?' – '+k.court:'');
      v.subj=v.subj||k.subject||'';if(k.fee)v.fee=k.fee;
    },
    body(v){
      const cl=splitLines(v.cl);
      return '<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(v.date)+'</div><h2 class="kt">عقد اتفاق أتعاب محاماة</h2>'
        +'<p>إنه في يوم '+arDate(v.date)+' بمدينة '+esc(OFFICE.city)+' تحرر هذا الاتفاق بين كل من:</p>'
        +'<p><b>أولًا:</b> <b>'+blank(v.cn)+'</b>'+(v.cid?' — الرقم القومي: '+esc(v.cid):'')+(v.caddr?' — ومقيم في: '+esc(v.caddr):'')+(v.cph?' — هاتف: '+esc(v.cph):'')+'، ويُسمى «الطرف الأول» (الموكل).</p>'
        +'<p><b>ثانيًا:</b> الأستاذ <b>كرم سامي المحمدي البربري</b> — '+esc(OFFICE.role)+' — ومقر مكتبه: '+esc(OFFICE.addr)+'، ويُسمى «الطرف الثاني» (المحامي).</p>'
        +'<h3>تمهيد</h3><p>رغب الطرف الأول في توكيل الطرف الثاني في '+blank(v.subj)+(v.cref?' ('+esc(v.cref)+')':'')+'، فاتفق الطرفان، وهما بكامل أهليتهما، على ما يلي:</p>'
        +'<h3>البند الأول: موضوع الاتفاق</h3><p>يوكّل الطرف الأول الطرف الثاني في مباشرة '+blank(v.subj)+(v.cref?' ('+esc(v.cref)+')':'')+' وما يتصل به من إجراءات أمام الجهات المختصة.</p>'
        +'<h3>البند الثاني: الأتعاب</h3><p class="kfee">اتفق الطرفان على أن تكون أتعاب الطرف الثاني مبلغًا إجماليًا قدره <b>'+(v.fee?numFmt(v.fee)+' جنيهًا مصريًا':'…………')+'</b>'+(v.fee?' <span class="ktaf">('+esc(tafqeet(v.fee))+')</span>':'')+'.</p>'
        +'<h3>البند الثالث: طريقة السداد</h3><p>'+blank(v.pm)+(v.pd?': '+nl2br(v.pd):'')+'.</p>'
        +'<h3>البند الرابع: المصاريف والأحكام العامة</h3><ol>'+cl.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'
        +sig(['الطرف الأول (الموكل)',['الطرف الثاني (المحامي)','كرم سامي المحمدي البربري']]);
    }
  },
  re:{
    title:'إعادة إعلان',
    icon:'📨',
    desc:'إعلان بهامش جانبي ومتن وتوقيع، مع بيانات المحكمة والقضية والجلسة',
    fields:[
      {k:'date',l:'تاريخ الإعلان',t:'date'},
      {k:'an',l:'اسم المعلن (طالب الإعلان)',t:'text'},
      {k:'ac',l:'صفة المعلن',t:'text'},
      {k:'aa',l:'عنوان / محل المعلن',t:'text'},
      {k:'tn',l:'اسم المعلن إليه',t:'text'},
      {k:'tc',l:'صفة المعلن إليه',t:'text'},
      {k:'ta',l:'عنوان المعلن إليه',t:'text'},
      {k:'court',l:'المحكمة',t:'text'},
      {k:'circuit',l:'الدائرة',t:'text'},
      {k:'caseNo',l:'رقم القضية',t:'text'},
      {k:'caseYear',l:'السنة',t:'text'},
      {k:'ctype',l:'موضوع / نوع الدعوى',t:'text'},
      {k:'sdate',l:'تاريخ الجلسة',t:'date',empty:1},
      {k:'facts',l:'الجلسات والوقائع',t:'area',rows:5},
      {k:'reqs',l:'المطلوب',t:'area'},
      {k:'margin',l:'بيانات إضافية للهامش الجانبي (سطر لكل بيان)',t:'area'}
    ],
    fill(k,c,v){
      v.an=c.name||v.an;v.ac=k.role||v.ac;v.aa=c.addr||v.aa;v.tn=k.opp||v.tn;
      v.court=k.court||'';v.circuit=k.circuit||'';v.caseNo=k.no||'';v.caseYear=k.year||'';v.ctype=k.subject||'';
    },
    body(v){
      const m=[];
      if(v.court)m.push('المحكمة: '+v.court);
      if(v.circuit)m.push('الدائرة: '+v.circuit);
      if(v.caseNo||v.caseYear)m.push('القضية رقم: '+(v.caseNo||'……')+' لسنة '+(v.caseYear||'……'));
      if(v.sdate)m.push('الجلسة: '+arDate(v.sdate));
      splitLines(v.margin).forEach(x=>m.push(x));
      return '<h2 class="kt">إعادة إعلان</h2><div class="kdate">'+esc(OFFICE.city)+' – '+arDate(v.date)+'</div><div class="kre"><div class="kmar">'+(m.length?m.map(x=>'<div>'+esc(x)+'</div>').join(''):'<div>&nbsp;</div>')+'</div><div class="kbody">'
        +'<p><b>بناءً على طلب:</b> '+blank(v.an)+(v.ac?' — '+esc(v.ac):'')+(v.aa?'، ومحله: '+esc(v.aa):'')+'.</p>'
        +'<p><b>أُعيد إعلان:</b> '+blank(v.tn)+(v.tc?' — '+esc(v.tc):'')+(v.ta?'، ويُخاطَب في: '+esc(v.ta):'')+'.</p>'
        +'<p><b>أمام:</b> '+blank(v.court)+(v.circuit?' – '+esc(v.circuit):'')+'، في الدعوى رقم '+blank(v.caseNo)+' لسنة '+blank(v.caseYear)+(v.ctype?' — '+esc(v.ctype):'')+(v.sdate?'، وذلك للحضور بجلسة '+arDate(v.sdate):'')+'.</p>'
        +'<h3>الجلسات والوقائع</h3><p>'+(nl2br(v.facts)||'…………')+'</p><h3>المطلوب</h3><p>'+(nl2br(v.reqs)||'…………')+'</p>'
        +'<p>ولأجل العلم بما جاء به والحضور في الموعد المحدد، مع حفظ كافة الحقوق.</p></div></div>'+sig(['طالب الإعلان / المحامي','ختم وتوقيع المحضر']);
    }
  },
  rc:{
    title:'إيصال تسليم مستندات',
    icon:'🧾',
    desc:'قائمة بالمستندات المستلمة مع إقرار الاستلام وتوقيع الطرفين',
    fields:[
      {k:'date',l:'تاريخ التسليم',t:'date'},
      {k:'rn',l:'اسم المستلم',t:'text'},
      {k:'rid',l:'الرقم القومي للمستلم (اختياري)',t:'text'},
      {k:'dn',l:'اسم المُسَلِّم',t:'text',def:()=>'الأستاذ '+LAW()+' — مكتب المحاماة'},
      {k:'cref',l:'القضية (اختياري)',t:'text'},
      {k:'docs',l:'قائمة المستندات (مستند في كل سطر)',t:'area',rows:6},
      {k:'notes',l:'ملاحظات (اختياري)',t:'area'}
    ],
    fill(k,c,v){
      v.rn=c.name||v.rn;v.rid=c.nid||'';v.cref='قضية رقم '+k.no+'/'+k.year+(k.court?' – '+k.court:'');
    },
    body(v){
      const d=splitLines(v.docs);
      return '<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(v.date)+'</div><h2 class="kt">إيصال تسليم مستندات</h2>'
        +'<p>أقر أنا / <b>'+blank(v.rn)+'</b>'+(v.rid?' — الرقم القومي: '+esc(v.rid):'')+' بأنني استلمت من / <b>'+blank(v.dn)+'</b> بتاريخ '+arDate(v.date)+(v.cref?' بشأن '+esc(v.cref):'')+' المستندات الموضحة أدناه، وهذا إقرار مني بذلك.</p>'
        +'<h3>المستندات المستلمة ('+numFmt(d.length)+')</h3><ol class="kdocs">'+(d.length?d.map(x=>'<li>'+esc(x)+'</li>').join(''):'<li>…………</li>')+'</ol>'
        +(v.notes?'<h3>ملاحظات</h3><p>'+nl2br(v.notes)+'</p>':'')+sig(['المستلم','المُسَلِّم']);
    }
  },
  cs:{
    title:'استشارة قانونية',
    icon:'⚖️',
    desc:'وقائع ورأي قانوني للمستفيد مع التوقيع',
    fields:[
      {k:'date',l:'تاريخ الاستشارة',t:'date'},
      {k:'ben',l:'المستفيد / الموكل',t:'text'},
      {k:'subj',l:'موضوع الاستشارة',t:'text'},
      {k:'facts',l:'الوقائع',t:'area',rows:5},
      {k:'op',l:'الرأي القانوني',t:'area',rows:7}
    ],
    fill(k,c,v){
      v.ben=c.name||v.ben;v.subj=v.subj||k.subject||'';
    },
    body(v){
      return '<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(v.date)+'</div><h2 class="kt">استشارة قانونية</h2><div class="kinfo"><div><b>المستفيد:</b> '+blank(v.ben)+'</div><div><b>التاريخ:</b> '+arDate(v.date)+'</div><div style="grid-column:1/-1"><b>الموضوع:</b> '+blank(v.subj)+'</div></div>'
        +'<h3>الوقائع</h3><p>'+(nl2br(v.facts)||'…………')+'</p><h3>الرأي القانوني</h3><p>'+(nl2br(v.op)||'…………')+'</p>'
        +'<p>هذه الاستشارة مبنية على الوقائع والمستندات التي قدمها المستفيد، ويتغير الرأي بتغيرها.</p>'+sig(['المحامي المستشار']);
    }
  }
};

const ORDER=['fee','re','rc','cs'];
const vals={};
let cur=null,box=null,ov=null,stm=null,rl=null,rcp=null;
/* مقدار خط لكل مستند على حدة: يبدأ من الإعداد العام عند فتح المستند، ولا يُحفظ ولا يغيّر العام */
let docFsState={key:null,val:null};
function docKey(){if(rl)return 'roll';if(rcp)return 'rcp';if(typeof cst!=='undefined'&&cst)return 'cst';if(cur)return 'tpl:'+cur;if(stm)return 'stm';return null}
function docFs(key){key=key||docKey();const base=clampN((window.kbCfg().print||{}).fs,9,20,12);
  if(docFsState.key!==key)docFsState={key,val:key==='tpl:rc'?Math.max(16,base):base};
  return docFsState.val}
function fontCtl(key){return '<div class="kbfsctl"><span>مقدار خط هذا المستند</span><button type="button" data-fs="-0.5" aria-label="تصغير الخط">−</button><b data-fsv>'+docFs(key)+'</b><button type="button" data-fs="0.5" aria-label="تكبير الخط">+</button><small>نقطة</small></div>'}
function applyDocFs(){if(!box)return;const d=box.querySelector('.kbsheet .kbdoc');if(d)d.style.fontSize=docFs()+'pt';
  const n=box.querySelector('[data-fsv]');if(n)n.textContent=docFs()}

function init(t){
  const v={date:todayIso()};
  t.fields.forEach(f=>{if(f.k!=='date')v[f.k]=f.def!==undefined?(typeof f.def==='function'?f.def():f.def):(f.t==='select'?f.o[0]:'')});
  return v;
}
function build(id){return shell(T[id].body(vals[id]),id==='fee'?'kbc':'')}
function close(){if(ov){ov.remove();ov=null;box=null}stm=null;rl=null;rcp=null;if(typeof cst!=='undefined')cst=null;document.removeEventListener('keydown',onEsc)}
function onEsc(e){if(e.key==='Escape')close()}
function openOv(){
  close();docFsState={key:null,val:null};
  ov=document.createElement('div');ov.className='modal kbt';ov.id='kbtOv';
  ov.innerHTML='<div class="mb kbtm"></div>';
  box=ov.firstChild;
  ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  document.body.appendChild(ov);
  document.addEventListener('keydown',onEsc);
}
function showList(){
  if(!box)openOv();
  cur=null;stm=null;rl=null;rcp=null;if(typeof cst!=='undefined')cst=null;
  box.innerHTML='<div class="kbt-top"><h3>🗂 نماذج المكتب</h3><div class="bar"><button type="button" class="btn o" data-a="close">إغلاق</button></div></div><p style="margin:0;color:#334155;font-weight:500">اختر نموذجًا، عبّئ بياناته، ثم اطبعه أو احفظه PDF بترويسة المكتب ومساحة التوقيع.</p><div class="kbt-cards">'+ORDER.map(id=>{const t=T[id];return '<button type="button" class="kbt-card" data-t="'+id+'"><div style="font-size:26px">'+t.icon+'</div><b>'+t.title+'</b><span>'+t.desc+'</span></button>'}).join('')+'</div>';
}
function fieldHTML(f,v){
  const val=esc(v[f.k]);
  let h='<label>'+f.l+'</label>';
  if(f.t==='select')h+='<select data-k="'+f.k+'">'+f.o.map(o=>'<option'+(v[f.k]===o?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
  else if(f.t==='area')h+='<textarea data-k="'+f.k+'" rows="'+(f.rows||3)+'">'+val+'</textarea>';
  else h+='<input data-k="'+f.k+'" type="'+(f.t==='number'?'number" min="0" step="any':f.t)+'" value="'+val+'">';
  if(f.taf)h+='<div class="kbt-taf" id="kbtTaf"></div>';
  return h;
}
function showEditor(id){
  if(!box)openOv();
  const t=T[id];cur=id;docFsState={key:null,val:null};
  if(!vals[id])vals[id]=init(t);
  const v=vals[id];
  const store=(typeof S!=='undefined'&&S&&S.cases)?S:null;
  let cases='';
  if(store&&store.cases.length){
    cases='<label>ربط بقضية من النظام (اختياري، يملأ البيانات تلقائيًا)</label><select id="kbtCase"><option value="">— بدون —</option>'+store.cases.map(k=>{
      const c=store.clients.find(x=>x.id==k.client)||{};
      return '<option value="'+esc(k.id)+'">'+esc(k.no+'/'+k.year+' – '+(k.subject||'')+' ('+(c.name||'')+')')+'</option>';
    }).join('')+'</select>';
  }
  box.innerHTML='<div class="kbt-top"><h3>'+t.icon+' '+t.title+'</h3><div class="bar"><button type="button" class="btn o" data-a="back">‹ النماذج</button><button type="button" class="btn" data-a="print">🖨 طباعة / حفظ PDF</button><button type="button" class="btn o" data-a="close">إغلاق</button></div></div><div class="kbt-grid"><div class="kbt-form">'+fontCtl('tpl:'+id)+cases+t.fields.map(f=>fieldHTML(f,v)).join('')+'<p class="kbt-note">النص مسودة قابلة للتعديل وتُراجع قانونيًا قبل التوقيع. للحفظ PDF اختر «حفظ كـ PDF» من نافذة الطباعة بمقاس A4. إن لم تفتح نافذة الطباعة (معاينة محصورة) فافتح الصفحة في تبويب مستقل.</p></div><div class="kbt-prev"><div class="kbsheet" id="kbtSheet"></div></div></div>';
  refresh();
}
function refresh(){
  if(!cur||!box)return;
  const sh=box.querySelector('#kbtSheet');
  if(sh)sh.innerHTML=build(cur);applyDocFs();
  const tf=box.querySelector('#kbtTaf');
  if(tf)tf.textContent=tafqeet(vals[cur].fee)||'اكتب المبلغ ليظهر التفقيط';
}
function printHtml(html,title,fs){
  let host=document.getElementById('tplPrint');
  if(!host){host=document.createElement('div');host.id='tplPrint';document.body.appendChild(host)}
  host.innerHTML=html;
  const doc=host.querySelector('.kbdoc');
  if(doc){doc.style.setProperty('font-size',clampN(fs==null?CFG.print.fs:fs,9,20,12)+'pt','important');doc.style.setProperty('line-height',clampN(CFG.print.lh,1.2,2.4,1.55),'important')}
  const oldTitle=document.title;
  document.title=title;
  document.body.classList.add('tpl-printing');
  const done=()=>{document.body.classList.remove('tpl-printing');document.title=oldTitle;window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);
  setTimeout(()=>{try{window.print()}catch(e){done()}},60);
}
function printDoc(){
  if(rl){printHtml(shell(rollBody(),'kball'),'رول الجلسات - '+rollDate(),docFs('roll'));return}
  if(rcp){const p=S.pays.find(x=>x.id===rcp.id)||{};printHtml(shell(rcpBody(),'kbc'),'إيصال قبض '+(p.rno||'')+' - '+(p.date||''),docFs('rcp'));return}
  if(typeof cst!=='undefined'&&cst){const c=S.clients.find(x=>x.id==cst.id)||{};printHtml(shell(cstBody()),'كشف حساب '+(c.name||'')+' - '+todayIso(),docFs('cst'));return}
  if(cur){const t=T[cur];printHtml(build(cur),t.title+' - '+OFFICE.city+' - '+vals[cur].date,docFs('tpl:'+cur));return}
  if(stm){stmCalc();const k=S.cases.find(x=>x.id==stm.id)||{};printHtml(shell(stmBody(),stm.big?'kball':''),'بيان القضية '+(k.no||'')+'-'+(k.year||'')+' - '+todayIso(),docFs('stm'))}
}

document.addEventListener('click',e=>{
  if(!box||!box.contains(e.target))return;
  const fb=e.target.closest('[data-fs]');
  if(fb){docFs();docFsState.val=clampN(Math.round((docFsState.val+ +fb.dataset.fs)*2)/2,9,20,12);applyDocFs();return}
  const b=e.target.closest('[data-a],[data-t]');
  if(!b)return;
  if(b.dataset.t)return showEditor(b.dataset.t);
  const a=b.dataset.a;
  if(a==='close')close();
  else if(a==='back')showList();
  else if(a==='print')printDoc();
});
document.addEventListener('input',e=>{
  if(!box||!cur||!e.target.dataset||!e.target.dataset.k)return;
  vals[cur][e.target.dataset.k]=e.target.value;
  refresh();
});
document.addEventListener('change',e=>{
  if(!box||!cur)return;
  const el=e.target;
  if(el.id==='kbtCase'){
    const store=typeof S!=='undefined'?S:null;
    if(!store||!el.value)return;
    const k=store.cases.find(x=>x.id==el.value);
    if(!k)return;
    const c=store.clients.find(x=>x.id==k.client)||{};
    T[cur].fill(k,c,vals[cur]);
    box.querySelectorAll('[data-k]').forEach(i=>{const x=vals[cur][i.dataset.k];i.value=x==null?'':x});
    refresh();
  }else if(el.dataset&&el.dataset.k){
    vals[cur][el.dataset.k]=el.value;
    refresh();
  }
});

function ensureBtn(){
  const nav=document.getElementById('nav');
  if(!nav||nav.querySelector('#tplBtn'))return;
  const b=document.createElement('button');
  b.id='tplBtn';
  b.type='button';
  b.innerHTML='<span class="nic">'+ico('<path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h4.6l2.2 2.6h8.2A1.5 1.5 0 0 1 21 8.1V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z"/><path d="M3 10.2h18l-1.4 7.1a1.8 1.8 0 0 1-1.8 1.4H6.2a1.8 1.8 0 0 1-1.8-1.4z" fill="#07392B" opacity=".35"/>')+'</span>نماذج';
  b.addEventListener('click',()=>{
    const sd=document.getElementById('side');
    if(sd)sd.classList.remove('open');
    showList();
  });
  nav.appendChild(b);
}
function boot(){
  ensureBtn();
  const nav=document.getElementById('nav');
  if(nav)new MutationObserver(ensureBtn).observe(nav,{childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();

/* ===== بيان تفصيلي بالقضية (طباعة) ===== */
const byD=(a,b)=>a.date>b.date?1:a.date<b.date?-1:0;
const byD2=(a,b)=>a.due>b.due?1:a.due<b.due?-1:0;
const mny=n=>numFmt(n)+' ج.م';
const sd=x=>x?new Date(x+'T00:00').toLocaleDateString('ar-EG',{year:'numeric',month:'2-digit',day:'2-digit'}):'—';
function stmInit(id){
  const k=S.cases.find(x=>x.id==id);if(!k)return false;
  const pays=S.pays.filter(p=>p.caseId==id).sort(byD).map(p=>({d:p.date,a:+p.amt||0,r:p.rno||'',n:[p.method,p.notes].filter(Boolean).join(' – ')}));
  const exps=S.exps.filter(e=>e.caseId==id).sort(byD).map(e=>({inc:e.kind!='مصروف للمكتب',d:e.date,t:[e.cat,e.notes].filter(Boolean).join(' – '),a:+e.amt||0,kd:e.kind||'',off:expOff(e),pst:expOff(e)?'':(e.pst=='مسدد'?'مسدد':'مطلوب'),pd:expPd(e)}));
  const paid=pays.reduce((s,p)=>s+p.a,0);
  stm={id,ses:true,tasks:true,tl:true,notes:false,fee:true,exp:true,total:+k.fee||0,paid,paidAuto:true,rem:(+k.fee||0)-paid,remMan:false,pays,exps};
  return true;
}
function stmCalc(){
  if(stm.paidAuto)stm.paid=stm.pays.reduce((s,p)=>s+(+p.a||0),0);
  if(!stm.remMan)stm.rem=(+stm.total||0)-(+stm.paid||0);
}
function stmBody(){
  const k=S.cases.find(x=>x.id==stm.id)||{},c=S.clients.find(x=>x.id==k.client)||{},td=todayIso();
  const ss=S.sessions.filter(s=>s.caseId==k.id).sort(byD);
  const nxt=ss.find(s=>!s.done&&s.date>=td),lateS=ss.filter(s=>!s.done&&s.date<td),lastS=ss.filter(s=>s.done).slice(-1)[0];
  const fin=k.status==='منتهية';
  const I=(l,v)=>'<div><b>'+l+':</b> '+(esc(v)||'—')+'</div>';
  let h='<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(td)+'</div><h2 class="kt">بيان تفصيلي بالقضية</h2>';
  h+='<div class="kinfo">'+I('رقم القضية',(k.no||'')+' لسنة '+(k.year||''))+I('نوع الدعوى',k.type)+I('المحكمة',k.court)+I('الدائرة',k.circuit)+I('الموكل',c.name)+I('صفة الموكل',k.role)+I('الخصم',k.opp)+I('تاريخ القيد',k.reg)+I('المحامي المسؤول',k.lawyer)+I('الحالة الحالية',k.status)+'<div style="grid-column:1/-1"><b>موضوع الدعوى:</b> '+(esc(k.subject)||'—')+'</div></div>';
  h+='<h3>موقف القضية وما انتهت إليه</h3><p>الحالة: <b>'+esc(k.status||'—')+'</b>'+(k.last?' — آخر إجراء: '+esc(k.last):'')+'.</p>';
  if(lastS)h+='<p>آخر جلسة منعقدة: '+arDate(lastS.date)+' — '+(esc(lastS.result)||'لم يُدوَّن قرارها')+'.</p>';
  if(fin)h+='<p>انتهت القضية'+(lastS&&lastS.result?' وكان آخر قرار: '+esc(lastS.result):'')+'.</p>';
  h+='<h3>الجلسة القادمة</h3>';
  if(nxt)h+='<p><b>'+arDate(nxt.date)+'</b>'+(nxt.req?' — المطلوب: '+esc(nxt.req):'')+'</p>'+(nxt.docs?'<p>المستندات المطلوب تحضيرها: '+esc(nxt.docs)+'</p>':'')+(nxt.notes?'<p>ملاحظات: '+nl2br(nxt.notes)+'</p>':'');
  else h+='<p>'+(fin?'لا توجد جلسات قادمة (القضية منتهية).':'لا توجد جلسة مجدولة حاليًا.')+'</p>';
  if(lateS.length)h+='<p class="kbsm">ملحوظة: توجد جلسة بتاريخ '+lateS.map(x=>arDate(x.date)).join('، ')+' لم يُسجَّل قرارها بعد.</p>';
  if(stm.ses&&ss.length)h+='<h3>سجل الجلسات</h3><table class="kbtb"><thead><tr><th>التاريخ</th><th>المطلوب</th><th>القرار / ما تم</th><th>الجلسة التالية</th></tr></thead><tbody>'+ss.map(s=>'<tr><td>'+sd(s.date)+'</td><td>'+(esc(s.req)||'—')+'</td><td>'+(s.done?(esc(s.result)||'—'):'لم تنعقد بعد')+'</td><td>'+(s.next?sd(s.next):'—')+'</td></tr>').join('')+'</tbody></table>';
  if(stm.tasks){
    const tk=S.tasks.filter(t=>t.caseId==k.id),dn=tk.filter(t=>t.status==='منجزة').sort((a,b)=>(a.doneAt||a.due)>(b.doneAt||b.due)?1:-1),up=tk.filter(t=>t.status!=='منجزة').sort(byD2);
    h+='<h3>سجل المهام</h3>';
    if(!tk.length)h+='<p>لا توجد مهام مسجّلة لهذه القضية.</p>';
    else{
      const nm=t=>(esc(t.title)||'—')+(t.type?' <span class="kbsm">('+esc(t.type)+')</span>':'');
      h+='<p><b>المهام المنفَّذة ('+dn.length+')</b></p>';
      h+=dn.length?'<table class="kbtb"><thead><tr><th>المهمة</th><th>تاريخ التنفيذ</th><th>الحالة</th></tr></thead><tbody>'+dn.map(t=>'<tr><td>'+nm(t)+'</td><td>'+(t.doneAt?sd(t.doneAt):'غير مدوَّن')+'</td><td>منفَّذة</td></tr>').join('')+'</tbody></table>':'<p>لا توجد مهام منفَّذة بعد.</p>';
      h+='<p><b>المهام القادمة / غير المنفَّذة ('+up.length+')</b></p>';
      h+=up.length?'<table class="kbtb"><thead><tr><th>المهمة</th><th>تاريخ الاستحقاق</th><th>الحالة</th></tr></thead><tbody>'+up.map(t=>'<tr><td>'+nm(t)+'</td><td>'+sd(t.due)+'</td><td>'+(t.due<td?'متأخرة ('+(esc(t.status)||'غير منفَّذة')+')':(esc(t.status)||'غير منفَّذة'))+'</td></tr>').join('')+'</tbody></table>':'<p>لا توجد مهام قادمة أو غير منفَّذة.</p>'
    }
  }
  if(stm.tl&&(k.timeline||[]).length)h+='<h3>السجل الزمني للإجراءات</h3><ol class="ktl">'+k.timeline.slice().sort((a,b)=>a.t>b.t?1:a.t<b.t?-1:0).map(x=>'<li><b>'+sd(x.t)+'</b> — '+esc(x.x)+'</li>').join('')+'</ol>';
  if(stm.notes&&k.notes)h+='<h3>ملاحظات قانونية</h3><p>'+nl2br(k.notes)+'</p>';
  if(stm.fee){
    stmCalc();
    h+='<h3>الأتعاب والمدفوعات</h3><table class="kbtb"><thead><tr><th>الأتعاب المتفق عليها</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody><tr><td class="nm2"><b>'+mny(stm.total)+'</b></td><td class="nm2"><b>'+mny(stm.paid)+'</b></td><td class="nm2"><b>'+mny(stm.rem)+'</b></td></tr></tbody></table>';
    if(stm.pays.length)h+='<table class="kbtb" style="table-layout:fixed;width:100%"><colgroup><col style="width:13%"><col style="width:13%"><col style="width:58%"><col style="width:16%"></colgroup><thead><tr><th>تاريخ الدفعة</th><th>رقم الإيصال</th><th>البيان</th><th>المبلغ</th></tr></thead><tbody>'+stm.pays.map(p=>'<tr><td>'+sd(p.d)+'</td><td>'+(esc(p.r)||'—')+'</td><td>'+(esc(p.n)||'دفعة أتعاب')+'</td><td class="nm2">'+mny(p.a)+'</td></tr>').join('')+'</tbody></table>';
  }
  if(stm.exp){
    const ex=stm.exps.filter(e=>e.inc);
    const pdOf=e=>e.off?0:(e.pst=='مسدد'?(+e.a||0):Math.min(+e.pd||0,+e.a||0));
    const rmOf=e=>e.off?0:Math.max(0,(+e.a||0)-pdOf(e));
    const unp=ex.filter(e=>!e.off&&e.pst!='مسدد'),pdl=ex.filter(e=>!e.off&&e.pst=='مسدد'),off=ex.filter(e=>e.off);
    const sm=(arr,f)=>arr.reduce((t,e)=>t+f(e),0);
    const row=(e,mode)=>'<tr><td>'+sd(e.d)+'</td><td>'+(esc(e.t)||'—')+'</td><td>'+(esc(e.kd)||'—')+'</td><td class="nm2">'+mny(e.a)+'</td>'+(mode=='unp'?'<td class="nm2">'+mny(pdOf(e))+'</td><td class="nm2">'+mny(rmOf(e))+'</td>':'')+'</tr>';
    h+='<h3 style="margin:10px 0 4px">المصروفات</h3>';
    if(!ex.length)h+='<p>لا توجد مصروفات مسجّلة.</p>';
    else{
      if(unp.length)h+='<h4 style="margin:6px 0 3px;font-size:13px">مصروفات غير مسددة</h4><table class="kbtb" style="table-layout:fixed;width:100%"><colgroup><col style="width:11%"><col style="width:37%"><col style="width:14%"><col style="width:12%"><col style="width:13%"><col style="width:13%"></colgroup><thead><tr><th>التاريخ</th><th>البيان</th><th>على حساب</th><th>القيمة</th><th>المسدد منها</th><th>المتبقي</th></tr></thead><tbody>'+unp.map(e=>row(e,'unp')).join('')+'<tr><td colspan="3"><b>إجمالي غير المسدد</b></td><td class="nm2"><b>'+mny(sm(unp,e=>+e.a||0))+'</b></td><td class="nm2"><b>'+mny(sm(unp,pdOf))+'</b></td><td class="nm2"><b>'+mny(sm(unp,rmOf))+'</b></td></tr></tbody></table>';
      if(pdl.length)h+='<h4 style="margin:6px 0 3px;font-size:13px">مصروفات مسددة</h4><table class="kbtb" style="table-layout:fixed;width:100%"><colgroup><col style="width:12%"><col style="width:52%"><col style="width:18%"><col style="width:18%"></colgroup><thead><tr><th>التاريخ</th><th>البيان</th><th>على حساب</th><th>القيمة</th></tr></thead><tbody>'+pdl.map(e=>row(e,'pd')).join('')+'<tr><td colspan="3"><b>إجمالي المسدد</b></td><td class="nm2"><b>'+mny(sm(pdl,e=>+e.a||0))+'</b></td></tr></tbody></table>';
      if(off.length)h+='<h4 style="margin:6px 0 3px;font-size:13px">مصروفات المكتب</h4><table class="kbtb" style="table-layout:fixed;width:100%"><colgroup><col style="width:12%"><col style="width:52%"><col style="width:18%"><col style="width:18%"></colgroup><thead><tr><th>التاريخ</th><th>البيان</th><th>على حساب</th><th>القيمة</th></tr></thead><tbody>'+off.map(e=>row(e,'off')).join('')+'<tr><td colspan="3"><b>إجمالي مصروفات المكتب</b></td><td class="nm2"><b>'+mny(sm(off,e=>+e.a||0))+'</b></td></tr></tbody></table>';
            h+='<p class="kbsm">المصروفات المدفوعة نيابة عن الموكل لا تُحسب ضمن الأتعاب.</p>';
    }
  }
  return h+sig(['المحامي المسؤول']);
}
function stmPrev(){const sh=box&&box.querySelector('#kbtSheet');if(sh)sh.innerHTML=shell(stmBody(),stm&&stm.big?'kball':'');applyDocFs()}
function stmRender(){
  if(!box)openOv();
  stmCalc();
  const sc=box.querySelector('.kbt-form'),top0=sc?sc.scrollTop:0;
  const o=(k,l)=>'<label class="kbt-chk"><input type="checkbox" data-s="opt" data-k="'+k+'"'+(stm[k]?' checked':'')+'> '+l+'</label>';
  let f=fontCtl('stm')+'<p class="kbt-note" style="margin-top:0">اختر ما يظهر في البيان. التعديل هنا يخص نسخة الطباعة فقط ولا يغيّر ملف القضية إلا إذا ضغطت «اعتماد الأتعاب في ملف القضية».</p>'
    +o('ses','سجل الجلسات')+o('tasks','سجل المهام')+o('tl','السجل الزمني للإجراءات')+o('notes','الملاحظات القانونية (داخلية، مخفية افتراضيًا)')+o('fee','الأتعاب والمدفوعات')+o('exp','المصروفات');
  if(stm.fee){
    f+='<div class="fsb"><h4>الأتعاب (قابلة للتعديل)</h4><label>إجمالي الأتعاب</label><input type="number" min="0" step="any" data-s="num" data-f="total" value="'+stm.total+'"><label>المدفوع</label><input type="number" min="0" step="any" data-s="num" data-f="paid" value="'+stm.paid+'"><label>المتبقي</label><input type="number" step="any" data-s="num" data-f="rem" value="'+stm.rem+'"><p>المتبقي يُحسب تلقائيًا ما لم تعدّله يدويًا. '+((stm.remMan||!stm.paidAuto)?'<a href="#" data-x="auto">إعادة الحساب التلقائي</a>':'')+'</p><label>الدفعات الظاهرة في البيان</label>'
      +stm.pays.map((p,i)=>'<div class="kbt-row"><input type="date" data-s="pay" data-i="'+i+'" data-f="d" value="'+esc(p.d)+'"><input data-s="pay" data-i="'+i+'" data-f="n" placeholder="البيان" value="'+esc(p.n)+'"><input type="number" min="0" step="any" data-s="pay" data-i="'+i+'" data-f="a" value="'+p.a+'"><button type="button" class="btn r s" data-x="delpay" data-i="'+i+'">×</button></div>').join('')
      +'<div class="bar" style="margin-top:6px"><button type="button" class="btn o s" data-x="addpay">+ دفعة</button><button type="button" class="btn o s" data-x="commit">اعتماد الأتعاب في ملف القضية</button></div></div>';
  }
  if(stm.exp){
    f+='<div class="fsb"><h4>المصروفات (قابلة للتعديل)</h4><p>علّم المصروفات التي تظهر في البيان. مصروفات المكتب غير معلَّمة افتراضيًا.</p>'
      +stm.exps.map((e,i)=>'<div class="kbt-row"><input type="checkbox" data-s="exp" data-i="'+i+'" data-f="inc"'+(e.inc?' checked':'')+'><input type="date" data-s="exp" data-i="'+i+'" data-f="d" value="'+esc(e.d)+'"><input data-s="exp" data-i="'+i+'" data-f="t" placeholder="البيان" value="'+esc(e.t)+'"><input type="number" min="0" step="any" data-s="exp" data-i="'+i+'" data-f="a" value="'+e.a+'">'+(e.off?'':'<select data-s="exp" data-i="'+i+'" data-f="pst"><option value="مطلوب"'+(e.pst!='مسدد'?' selected':'')+'>غير مسدد</option><option value="مسدد"'+(e.pst=='مسدد'?' selected':'')+'>مسدد</option></select>')+'<button type="button" class="btn r s" data-x="delexp" data-i="'+i+'">×</button></div>').join('')
      +'<button type="button" class="btn o s" data-x="addexp">+ مصروف</button></div>';
  }
  const k=S.cases.find(x=>x.id==stm.id)||{};
  box.innerHTML='<div class="kbt-top"><h3>🖨 بيان القضية — '+esc((k.no||'')+'/'+(k.year||''))+'</h3><div class="bar"><button type="button" class="btn" data-a="print">🖨 طباعة / حفظ PDF</button><button type="button" class="btn o" data-x="reset">إعادة ضبط</button><button type="button" class="btn o" data-a="close">إغلاق</button></div></div><div class="kbt-grid"><div class="kbt-form">'+f+'</div><div class="kbt-prev"><div class="kbsheet" id="kbtSheet"></div></div></div>';
  const nf=box.querySelector('.kbt-form');if(nf)nf.scrollTop=top0;
  stmPrev();
}
function stmSync(el){['paid','rem'].forEach(f=>{const i=box.querySelector('[data-s=num][data-f='+f+']');if(i&&i!==el)i.value=stm[f]})}
document.addEventListener('input',e=>{
  if(!stm||!box||!box.contains(e.target))return;
  const el=e.target,s=el.dataset&&el.dataset.s;if(!s)return;
  if(s==='opt'){stm[el.dataset.k]=el.checked;stmRender();return}
  if(s==='num'){const f=el.dataset.f;stm[f]=+el.value||0;if(f==='paid')stm.paidAuto=false;if(f==='rem')stm.remMan=true;stmCalc();stmSync(el)}
  else if(s==='pay'){const r=stm.pays[+el.dataset.i],f=el.dataset.f;if(!r)return;r[f]=f==='a'?(+el.value||0):el.value;stmCalc();stmSync(el)}
  else if(s==='exp'){const r=stm.exps[+el.dataset.i],f=el.dataset.f;if(!r)return;r[f]=f==='inc'?el.checked:f==='a'?(+el.value||0):el.value}
  stmPrev();
});
document.addEventListener('click',async e=>{
  if(!stm||!box||!box.contains(e.target))return;
  const b=e.target.closest('[data-x]');if(!b)return;
  e.preventDefault();
  const x=b.dataset.x,i=+b.dataset.i;
  if(x==='addpay')stm.pays.push({d:todayIso(),a:0,n:''});
  else if(x==='delpay')stm.pays.splice(i,1);
  else if(x==='auto'){stm.paidAuto=true;stm.remMan=false}
  else if(x==='delexp')stm.exps.splice(i,1);
  else if(x==='addexp')stm.exps.push({inc:true,d:todayIso(),t:'',a:0,kd:'نيابة عن العميل',off:false,pst:'مطلوب',pd:0});
  else if(x==='reset')stmInit(stm.id);
  else if(x==='commit'){
    stmCalc();const k=S.cases.find(y=>y.id==stm.id);if(!k)return;
    if(!await kbC('سيتم تغيير «الأتعاب المتفق عليها» في ملف القضية من '+mny(k.fee)+' إلى '+mny(stm.total)+'. هل تريد المتابعة؟'))return;
    k.fee=stm.total;save();render();status('تم تحديث الأتعاب في ملف القضية ✓');return;
  }
  stmRender();
});

/* ===== كشف حساب الموكل (طباعة) ===== */
let cst=null;
function cstBody(){
  const c=S.clients.find(x=>x.id==cst.id)||{},ks=S.cases.filter(k=>k.client==cst.id).filter(k=>cst.sel[k.id]!==false),td=todayIso();
  let tf=0,tp=0,te=0,ovN=0,ovA=0,h='<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(td)+'</div><h2 class="kt">كشف حساب الموكل</h2>';
  h+='<div class="kinfo"><div><b>الموكل:</b> '+(esc(c.name)||'—')+'</div><div><b>الهاتف:</b> '+(esc(c.phone)||'—')+'</div><div><b>الرقم القومي:</b> '+(esc(c.nid)||'—')+'</div><div><b>عدد القضايا:</b> '+numFmt(ks.length)+'</div></div>';
  if(!ks.length)h+='<p>لا توجد قضايا محددة.</p>';
  ks.forEach(k=>{
    const pays=S.pays.filter(p=>p.caseId==k.id).sort(byD),pd=pays.reduce((s,p)=>s+(+p.amt||0),0),fee=+k.fee||0,ex=S.exps.filter(e=>e.caseId==k.id&&e.kind!=='مصروف للمكتب').sort(byD),exs=ex.reduce((s,e)=>s+(+e.amt||0),0),ins=(k.inst||[]).slice().sort((a,b)=>a.due>b.due?1:a.due<b.due?-1:0);
    tf+=fee;tp+=pd;te+=exs;{const pi=new Set(pays.map(p=>p.id)),ov=ins.filter(x=>!(x.payId&&pi.has(x.payId))&&x.due<td);ovN+=ov.length;ovA+=ov.reduce((s,x)=>s+(+x.amt||0),0)}
    h+='<h3>قضية '+esc((k.no||'')+'/'+(k.year||''))+' — '+esc(k.subject||'')+'</h3><p class="kbsm">'+esc([k.court,k.circuit,k.status].filter(Boolean).join(' · '))+'</p>';
    h+='<table class="kbtb"><thead><tr><th>الأتعاب المتفق عليها</th><th>المدفوع</th><th>المتبقي</th></tr></thead><tbody><tr><td class="nm2"><b>'+mny(fee)+'</b></td><td class="nm2"><b>'+mny(pd)+'</b></td><td class="nm2"><b>'+mny(fee-pd)+'</b></td></tr></tbody></table>';
    if(pays.length)h+='<table class="kbtb" style="table-layout:fixed;width:100%"><colgroup><col style="width:15%"><col style="width:17%"><col style="width:50%"><col style="width:18%"></colgroup><thead><tr><th>تاريخ الدفعة</th><th>الطريقة</th><th>البيان</th><th>المبلغ</th></tr></thead><tbody>'+pays.map(p=>'<tr><td>'+sd(p.date)+'</td><td>'+(esc(p.method)||'—')+'</td><td>'+(esc(p.notes)||'دفعة أتعاب')+'</td><td class="nm2">'+mny(p.amt)+'</td></tr>').join('')+'</tbody></table>';
    if(cst.ins&&ins.length){const pdIds=new Set(pays.map(p=>p.id));h+='<table class="kbtb"><thead><tr><th>القسط</th><th>الاستحقاق</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>'+ins.map(x=>{const ok=x.payId&&pdIds.has(x.payId),late=!ok&&x.due<td;return '<tr><td>'+(esc(x.note)||'قسط')+'</td><td>'+sd(x.due)+'</td><td class="nm2">'+mny(x.amt)+'</td><td>'+(ok?'مدفوع':late?'متأخر':'قادم')+'</td></tr>'}).join('')+'</tbody></table>'}
    if(cst.exp&&ex.length)h+='<table class="kbtb"><thead><tr><th>التاريخ</th><th>مصروفات مدفوعة نيابة عن الموكل</th><th>القيمة</th></tr></thead><tbody>'+ex.map(e=>'<tr><td>'+sd(e.date)+'</td><td>'+(esc([e.cat,e.notes].filter(Boolean).join(' – '))||'—')+'</td><td class="nm2">'+mny(e.amt)+'</td></tr>').join('')+'</tbody></table>';
  });
  h+='<h3>الإجمالي</h3><table class="kbtb"><thead><tr><th>إجمالي الأتعاب</th><th>إجمالي المدفوع</th><th>إجمالي المتبقي</th>'+(cst.exp?'<th>مصروفات نيابة عن الموكل</th>':'')+'</tr></thead><tbody><tr><td class="nm2"><b>'+mny(tf)+'</b></td><td class="nm2"><b>'+mny(tp)+'</b></td><td class="nm2"><b>'+mny(tf-tp)+'</b></td>'+(cst.exp?'<td class="nm2"><b>'+mny(te)+'</b></td>':'')+'</tr></tbody></table>';
  if(ovN)h+='<p class="kbsm"><b>أقساط متأخرة السداد:</b> '+numFmt(ovN)+' قسط بإجمالي '+mny(ovA)+'</p>';
  if(cst.exp)h+='<p class="kbsm">المصروفات المدفوعة نيابة عن الموكل لا تُحسب ضمن الأتعاب.</p>';
  return h+sig(['الموكل (استلام الكشف)','المحامي المسؤول']);
}
function cstRender(){
  if(!box)openOv();
  const c=S.clients.find(x=>x.id==cst.id)||{},ks=S.cases.filter(k=>k.client==cst.id);
  const o=(k,l)=>'<label class="kbt-chk"><input type="checkbox" data-s="copt" data-k="'+k+'"'+(cst[k]?' checked':'')+'> '+l+'</label>';
  box.innerHTML='<div class="kbt-top"><h3>🖨 كشف حساب الموكل — '+esc(c.name||'')+'</h3><div class="bar"><button type="button" class="btn" data-a="print">🖨 طباعة / حفظ PDF</button><button type="button" class="btn o" data-a="close">إغلاق</button></div></div><div class="kbt-grid"><div class="kbt-form">'+fontCtl('cst')+'<p class="kbt-note" style="margin-top:0">يُبنى الكشف من بيانات النظام مباشرة. اختر القضايا وما يظهر فيه.</p>'+o('ins','جدول الأقساط')+o('exp','المصروفات نيابة عن الموكل')+'<label>القضايا المضمّنة</label>'+ks.map(k=>'<label class="kbt-chk"><input type="checkbox" data-s="ccase" data-id="'+esc(k.id)+'"'+(cst.sel[k.id]!==false?' checked':'')+'> '+esc(k.no+'/'+k.year+' – '+(k.subject||''))+'</label>').join('')+'</div><div class="kbt-prev"><div class="kbsheet" id="kbtSheet">'+shell(cstBody())+'</div></div></div>';applyDocFs();
}
document.addEventListener('change',e=>{
  if(!cst||!box||!box.contains(e.target))return;
  const el=e.target,s=el.dataset&&el.dataset.s;
  if(s==='copt')cst[el.dataset.k]=el.checked;else if(s==='ccase')cst.sel[el.dataset.id]=el.checked;else return;
  cstRender();
});
/* ===== رول الجلسات اليومي (جلسات + أعمال إدارية) ===== */
const addD=(s,n)=>{const x=new Date(s+'T00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
function rollDate(){return rl.mode==='today'?todayIso():rl.mode==='tom'?addD(todayIso(),1):(rl.date||todayIso())}
function rollTasks(){const dt=rollDate();return S.tasks.filter(t=>isAdm(t)&&t.status!=='منجزة'&&((t.due===dt&&!rl.off[t.id])||rl.extra[t.id])).sort((a,b)=>a.due>b.due?1:a.due<b.due?-1:(+a.seq||0)-(+b.seq||0))}
function rollPending(dt){let p=addD(dt,-1);while([5,6].includes(new Date(p+'T00:00').getDay()))p=addD(p,-1);
return S.sessions.filter(s=>!s.done&&!s.result&&s.date>=p&&s.date<dt&&S.cases.find(k=>k.id===s.caseId&&k.status!=='منتهية')).sort((a,b)=>a.date>b.date?1:a.date<b.date?-1:0)}
function rollBody(){
  const dt=rollDate(),ss=S.sessions.filter(s=>s.date===dt&&liveSes(s)),G={};
  ss.forEach(s=>{const k=S.cases.find(x=>x.id===s.caseId)||{},key=(k.court||'—')+'\u0001'+(k.circuit||'—');(G[key]=G[key]||[]).push(s)});
  const keys=Object.keys(G).sort((a,b)=>a.localeCompare(b,'ar'));
  const caseNo=s=>{const k=S.cases.find(x=>x.id===s.caseId)||{};return parseInt(k.no,10)||0};
  let n=0,rows='';
  keys.forEach(key=>{
    const [court,circ]=key.split('\u0001');
    rows+='<tr class="grp"><td colspan="5">🏛 '+esc(court)+' — الدائرة: '+esc(circ)+'</td></tr>';
    G[key].sort((a,b)=>caseNo(a)-caseNo(b)).forEach(s=>{
      const k=S.cases.find(x=>x.id===s.caseId)||{},c=S.clients.find(x=>x.id===k.client)||{};
      const prev=S.sessions.filter(x=>x.caseId===s.caseId&&x.done&&x.date<s.date).sort(byD).slice(-1)[0];
      const pv=prev?((prev.result||'')+(prev.todo?' — المطلوب: '+prev.todo:'')):(k.last||'');
      n++;
      rows+='<tr><td>'+numFmt(n)+'</td><td><b>'+esc((k.no||'')+'/'+(k.year||''))+'</b><br><span class="kbsm">'+esc(k.type||'')+(k.subject?' — '+esc(k.subject):'')+'</span></td><td><b>'+(esc(c.name)||'—')+'</b><br><span class="kbsm">ضد: '+(esc(k.opp)||'—')+'</span></td><td><b>القرار السابق:</b> '+(esc(pv)||'—')+'<br><b>المطلوب:</b> '+(esc(s.req)||'—')+(s.docs?'<br><b>مستندات:</b> '+esc(s.docs):'')+'</td><td class="res"></td></tr>';
    });
  });
  const tk=rollTasks(),pn=rollPending(dt);let an=0;
  const pRow=s=>{const k=S.cases.find(x=>x.id===s.caseId)||{},c=S.clients.find(x=>x.id===k.client)||{};return '<tr><td>'+numFmt(++an)+'</td><td>'+sd(dt)+'</td><td><b>'+esc(k.no?k.no+'/'+k.year:'')+'</b> '+esc([k.court,k.circuit].filter(Boolean).join(' – '))+'<br>'+(esc(c.name)||'—')+' ضد '+(esc(k.opp)||'—')+'</td><td><b>تسجيل نتيجة جلسة '+sd(s.date)+'</b><br><span class="kbsm">لم يُدوَّن قرارها'+(s.req?' — المطلوب: '+esc(s.req):'')+'</span></td><td class="res"><span class="chk"></span> تم</td></tr>'};
  let h='<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(todayIso())+'</div><h2 class="kt">رول الجلسات</h2>';
  h+='<div class="kinfo"><div><b>تاريخ الرول:</b> '+arDate(dt)+'</div><div><b>عدد الجلسات:</b> '+numFmt(ss.length)+'</div><div><b>عدد المحاكم / الدوائر:</b> '+numFmt(keys.length)+'</div><div><b>الأعمال الإدارية:</b> '+numFmt(tk.length+pn.length)+'</div></div>';
  h+='<h3>أولًا: الجلسات</h3><table class="kbtb kroll"><colgroup><col style="width:5%"><col style="width:19%"><col style="width:22%"><col style="width:28%"><col style="width:26%"></colgroup><thead><tr><th>م</th><th>القضية</th><th>الموكل / الخصم</th><th>الطلب / القرار السابق</th><th>النتيجة (تُكتب يدويًا)</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5" style="text-align:center">لا توجد جلسات في هذا التاريخ</td></tr>')+'</tbody></table>';
  h+='<h3>ثانيًا: الأعمال الإدارية المطلوبة</h3><table class="kbtb kroll"><colgroup><col style="width:7%"><col style="width:11%"><col style="width:28%"><col style="width:26%"><col style="width:28%"></colgroup><thead><tr><th>م</th><th>الاستحقاق</th><th>القضية / الموكل / الخصم</th><th>الإجراء المطلوب</th><th>تم التنفيذ / النتيجة</th></tr></thead><tbody>'+((pn.length||tk.length)?pn.map(pRow).join('')+tk.map(t=>{
    const i=admInfo(t);
    return '<tr><td>'+numFmt(++an)+'<br><span class="kbsm">'+esc(admNo(t))+'</span></td><td>'+sd(t.due)+(t.due<dt?'<br><span class="kbsm">(متأخر)</span>':'')+'</td><td><b>'+esc(i.no)+'</b> '+esc(i.court)+'<br>'+(esc(i.cl)||'—')+' ضد '+(esc(i.opp)||'—')+'</td><td><b>'+esc(t.title)+'</b>'+(t.notes?'<br><span class="kbsm">'+esc(t.notes)+'</span>':'')+'</td><td class="res"><span class="chk"></span> تم</td></tr>'}).join(''):'<tr><td colspan="5" style="text-align:center">لا توجد أعمال إدارية لهذا الرول</td></tr>')+'</tbody></table>';
  return h;
}
function rollRender(){
  if(!box)openOv();
  const dt=rollDate(),sc=box.querySelector('.kbt-form'),top0=sc?sc.scrollTop:0;
  const all=S.tasks.filter(t=>isAdm(t)&&t.status!=='منجزة').sort((a,b)=>a.due>b.due?1:a.due<b.due?-1:(+a.seq||0)-(+b.seq||0));
  const rd=(v,l)=>'<label class="kbt-chk"><input type="radio" name="rlm" data-s="rlm" value="'+v+'"'+(rl.mode===v?' checked':'')+'> '+l+'</label>';
  let f=fontCtl('roll')+'<p class="kbt-note" style="margin-top:0">اختر تاريخ الرول؛ تُجلب الجلسات والأعمال الإدارية المطابقة تلقائيًا، ويمكنك ضمّ أعمال إدارية أخرى بتاريخ مختلف.</p><label>تاريخ الرول</label>'+rd('today','اليوم')+rd('tom','الغد')+rd('date','تاريخ محدد')+(rl.mode==='date'?'<input type="date" data-s="rld" value="'+esc(rl.date)+'">':'');
  f+='<div class="fsb"><h4>الأعمال الإدارية</h4><p>المعلَّمة تظهر في الجزء السفلي من الورقة.</p>'+(rollPending(dt).length?'<p>✓ أُضيفت تلقائيًا '+rollPending(dt).length+' جلسة لم يُدوَّن قرارها.</p>':'')+(all.map(t=>{
    const auto=t.due===dt,on=auto?!rl.off[t.id]:!!rl.extra[t.id],i=admInfo(t);
    return '<label class="kbt-chk"><input type="checkbox" data-s="rlt" data-id="'+esc(t.id)+'"'+(on?' checked':'')+'> <span><b>'+esc(admNo(t))+'</b> '+esc(t.title)+' — '+esc(i.no)+' ('+esc(i.cl)+') · '+sd(t.due)+(auto?' ✓ بتاريخ الرول':(t.due<dt?' ⚠ متأخر':''))+'</span></label>'}).join('')||'<p>لا توجد أعمال إدارية قائمة.</p>')+'</div>';
  box.innerHTML='<div class="kbt-top"><h3>🖨 رول الجلسات — '+sd(dt)+'</h3><div class="bar"><button type="button" class="btn" data-a="print">🖨 طباعة / حفظ PDF</button><button type="button" class="btn o" data-a="close">إغلاق</button></div></div><div class="kbt-grid"><div class="kbt-form">'+f+'</div><div class="kbt-prev"><div class="kbsheet" id="kbtSheet">'+shell(rollBody(),'kball')+'</div></div></div>';applyDocFs();
  const nf=box.querySelector('.kbt-form');if(nf)nf.scrollTop=top0;
}
document.addEventListener('change',e=>{
  if(!rl||!box||!box.contains(e.target))return;
  const el=e.target,s=el.dataset&&el.dataset.s;
  if(s==='rlm')rl.mode=el.value;
  else if(s==='rld')rl.date=el.value||rl.date;
  else if(s==='rlt'){const t=S.tasks.find(x=>x.id===el.dataset.id);if(!t)return;
    if(t.due===rollDate()){if(el.checked)delete rl.off[t.id];else rl.off[t.id]=1}
    else{if(el.checked)rl.extra[t.id]=1;else delete rl.extra[t.id]}}
  else return;
  rollRender();
});
window.kbRoll=function(mode){openOv();cur=null;rl={mode:mode||'tom',date:addD(todayIso(),1),extra:{},off:{}};rollRender()};

/* ===== إيصال القبض المتسلسل (طباعة بترويسة المكتب) ===== */
function rcpBody(){
  const p=S.pays.find(x=>x.id===rcp.id)||{},k=S.cases.find(x=>x.id===p.caseId)||{},c=S.clients.find(x=>x.id===k.client)||{};
  const pd=S.pays.filter(x=>x.caseId===k.id).reduce((s,x)=>s+(+x.amt||0),0),fee=+k.fee||0;
  let h='<div class="kdate">'+esc(OFFICE.city)+' – '+arDate(p.rdate||p.date)+'</div><h2 class="kt">إيصال قبض</h2>';
  h+='<div class="kinfo"><div><b>رقم الإيصال:</b> '+esc(p.rno||'—')+'</div><div><b>تاريخ التحصيل:</b> '+sd(p.date)+'</div><div><b>استلمنا من:</b> '+(esc(c.name)||'—')+'</div><div><b>طريقة الدفع:</b> '+(esc(p.method)||'—')+'</div><div style="grid-column:1/-1"><b>مبلغ وقدره:</b> '+mny(p.amt)+' ('+esc(tafqeet(p.amt))+')</div><div style="grid-column:1/-1"><b>وذلك عن:</b> '+(esc(p.notes)||'دفعة أتعاب')+' — قضية '+esc((k.no||'')+'/'+(k.year||''))+(k.subject?' ('+esc(k.subject)+')':'')+'</div></div>';
  h+='<table class="kbtb"><thead><tr><th>الأتعاب المتفق عليها</th><th>إجمالي المحصّل على القضية حتى الآن</th><th>المتبقي</th></tr></thead><tbody><tr><td class="nm2"><b>'+mny(fee)+'</b></td><td class="nm2"><b>'+mny(pd)+'</b></td><td class="nm2"><b>'+mny(fee-pd)+'</b></td></tr></tbody></table>';
  return h+sig(['المستلم (المحاسب / المحامي)','الموكل (توقيع بالاستلام)']);
}
function rcpRender(){
  if(!box)openOv();
  box.innerHTML='<div class="kbt-top"><h3>🧾 إيصال قبض رقم '+esc((S.pays.find(x=>x.id===rcp.id)||{}).rno||'')+'</h3><div class="bar"><button type="button" class="btn" data-a="print">🖨 طباعة / حفظ PDF</button><button type="button" class="btn o" data-a="close">إغلاق</button></div></div>'+fontCtl('rcp')+'<div class="kbt-prev"><div class="kbsheet" id="kbtSheet">'+shell(rcpBody(),'kbc')+'</div></div>';applyDocFs();
}
window.kbReceipt=function(id){const p=S.pays.find(x=>x.id===id);if(!p)return;if(stampRno(p))save();openOv();cur=null;rcp={id};rcpRender()};

window.kbClientStatement=function(id){if(!S.clients.some(x=>x.id==id))return;openOv();cst={id,ins:true,exp:true,sel:{}};cstRender()};
window.kbStatement=function(id){openOv();if(!stmInit(id)){close();return}stmRender()};
window.kbTplReset=()=>{Object.keys(vals).forEach(k=>delete vals[k])};

window.kbTemplates={open:showList,tafqeet};
})();

(function(){
'use strict';

/* ==================== إعداد الربط مع جهات اتصال جوجل ====================
   ضع هنا الـ Client ID الذي أنشأته من Google Cloud Console
   (شكله: 1234567890-abcdefg123.apps.googleusercontent.com)
   هذا المعرّف ليس سرًّا ويمكن أن يظهر في الصفحة. لا تضع Client Secret أبدًا. */
const GOOGLE_CLIENT_ID='553135013811-67loqnuoqfsm3vnoduhl0fitb56cog51.apps.googleusercontent.com';
/* ====================================================================== */

const SC_CONTACTS='https://www.googleapis.com/auth/contacts.readonly';
const SCOPE=SC_CONTACTS+' https://www.googleapis.com/auth/userinfo.email';
const FLAG='kb_gc_used';
const LIM=50;
let tok=null,tokExp=0,contacts=null,acct='',loading=null;

const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lat=s=>String(s==null?'':s).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
const normTxt=s=>lat(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
/* تحويل الرقم لصيغة يقبلها النظام: +20 10... → 010... ، وغير المصري يبقى بصيغة دولية */
function normPhone(v){
  let s=lat(v).replace(/[\s\-().\u200e\u200f\u202a-\u202e]/g,'');
  if(s.indexOf('00')===0)s='+'+s.slice(2);
  if(/^\+?201[0125]\d{8}$/.test(s))return '0'+s.replace(/^\+?20/,'');
  return s;
}
const TYPES={mobile:'جوال',home:'منزل',work:'عمل',workMobile:'جوال العمل',main:'رئيسي',homeFax:'فاكس',workFax:'فاكس',otherFax:'فاكس',pager:'بيجر',googleVoice:'Google Voice',other:'آخر'};

/* ---------- تحميل مكتبة Google Identity Services ---------- */
function loadGIS(){
  if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();
  return new Promise((ok,no)=>{
    let s=document.getElementById('gsiJs');
    if(s&&s.dataset.failed){s.remove();s=null}
    if(!s){s=document.createElement('script');s.id='gsiJs';s.src='https://accounts.google.com/gsi/client';s.async=true;
      s.onerror=()=>{s.dataset.failed='1'};document.head.appendChild(s)}
    s.addEventListener('load',()=>ok());
    s.addEventListener('error',()=>no(new Error('GISLOAD')));
  });
}

/* ---------- الحصول على Access Token (ينتهي بعد ساعة ويُحفظ في الذاكرة فقط) ---------- */
function token(prompt){
  if(!GOOGLE_CLIENT_ID||GOOGLE_CLIENT_ID.indexOf('PASTE_')===0)return Promise.reject(new Error('NOID'));
  return loadGIS().then(()=>new Promise((ok,no)=>{
    google.accounts.oauth2.initTokenClient({
      client_id:GOOGLE_CLIENT_ID,
      scope:SCOPE,
      callback:r=>{
        if(r.error)return no(new Error(r.error));
        if(!google.accounts.oauth2.hasGrantedAllScopes(r,SC_CONTACTS))return no(new Error('NOSCOPE'));
        tok=r.access_token;
        tokExp=Date.now()+Math.max(60,(+r.expires_in||3600)-60)*1000;
        try{localStorage.setItem(FLAG,'1')}catch(e){}
        ok(tok);
      },
      error_callback:e=>no(new Error((e&&e.type)||'popup_error'))
    }).requestAccessToken({prompt:prompt||''});
  }));
}
const valid=()=>!!tok&&Date.now()<tokExp;

/* ---------- استدعاء Google APIs ---------- */
async function api(url){
  const r=await fetch(url,{headers:{Authorization:'Bearer '+tok}});
  if(r.status===401){tok=null;throw new Error('EXPIRED')}
  if(!r.ok){
    let m='';try{m=((await r.json()).error||{}).message||''}catch(e){}
    const x=new Error(m||('HTTP '+r.status));x.status=r.status;throw x;
  }
  return r.json();
}
const getAcct=()=>api('https://www.googleapis.com/oauth2/v3/userinfo').then(j=>j.email||'').catch(()=>'');

/* تحميل كل جهات الاتصال التي لها أرقام (صفحات من 1000) ثم البحث محليًا */
async function loadContacts(){
  if(contacts)return contacts;
  if(loading)return loading;
  loading=(async()=>{
    const out=[],seen=new Set();let pt='';
    do{
      const j=await api('https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers&pageSize=1000'+(pt?'&pageToken='+encodeURIComponent(pt):''));
      (j.connections||[]).forEach(p=>{
        const nm=((p.names||[])[0]||{}).displayName||'';
        (p.phoneNumbers||[]).forEach(ph=>{
          if(!ph.value)return;
          const pn=normPhone(ph.value),key=normTxt(nm)+'|'+pn;
          if(seen.has(key))return;seen.add(key);
          out.push({name:nm,p:pn,n:normTxt(nm),d:lat(ph.value).replace(/\D/g,''),tl:TYPES[ph.type]||ph.formattedType||''});
        });
      });
      pt=j.nextPageToken||'';
    }while(pt);
    contacts=out;return out;
  })();
  try{return await loading}finally{loading=null}
}

/* ---------- البحث بالاسم أو بالرقم ---------- */
function search(q){
  const raw=lat(q).trim();
  const digits=raw.replace(/\D/g,'');
  if(!raw||(/^[\d\s+\-()]+$/.test(raw)&&!digits))return{all:true,list:contacts.slice(0,30)};
  if(/^[\d\s+\-()]+$/.test(raw)){
    const alts=[digits],m=raw.replace(/[\s\-().]/g,'').match(/^(?:\+|00)20(\d*)$/);
    if(m&&m[1])alts.push('0'+m[1]); /* +20 111… يطابق 0111… */
    return{list:contacts.filter(c=>alts.some(x=>c.d.indexOf(x)>-1||c.p.indexOf(x)>-1))};
  }
  const t=normTxt(raw).split(' ');
  return{list:contacts.filter(c=>t.every(w=>c.n.indexOf(w)>-1))};
}

function errText(e){
  const c=(e&&e.message)||'';
  if(c==='NOID')return 'لم يُضبط Client ID بعد. افتح الملف وضع المعرّف في المتغير GOOGLE_CLIENT_ID.';
  if(c==='GISLOAD')return 'تعذّر تحميل مكتبة جوجل. تحقق من الاتصال بالإنترنت وأعد المحاولة.';
  if(c==='popup_closed'||c==='popup_failed_to_open')return 'أُغلقت نافذة جوجل قبل إتمام الربط، أو حجبها المتصفح. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.';
  if(c==='access_denied')return 'لم يتم منح الإذن. أعد المحاولة ووافق على عرض جهات الاتصال.';
  if(c==='NOSCOPE')return 'لم تُحدَّد صلاحية «عرض جهات الاتصال» في شاشة الموافقة. أعد المحاولة وفعّل هذا الخيار.';
  if(c==='EXPIRED')return 'انتهت صلاحية الاتصال. سجّل الدخول من جديد.';
  if(e&&e.status===403&&/people api|not been used|disabled/i.test(c))return 'خدمة People API غير مفعّلة في مشروع جوجل. فعّلها من Library ثم أعد المحاولة بعد دقيقة.';
  if(e&&e.status===403)return 'رفضت جوجل الطلب (403): '+c;
  if(e instanceof TypeError)return 'تعذّر الاتصال بجوجل. تحقق من الإنترنت.';
  return 'تعذّر الربط: '+c;
}

/* ---------- تعبئة الخانة من جهة الاتصال المختارة ---------- */
function pick(inp,c){
  if(!c)return;
  inp.value=c.p;
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  if(inp.name==='phone'){ /* الاسم يُملأ فقط إن كان فارغًا */
    const f=inp.closest('form'),nm=f&&f.querySelector('input[name="name"]');
    if(nm&&!nm.value.trim()&&c.name){nm.value=c.name;nm.dispatchEvent(new Event('input',{bubbles:true}))}
  }
  inp.focus();
}

/* ---------- نافذة البحث ---------- */
function openSearch(inp){
  loadGIS().catch(()=>{}); /* تحميل مسبق حتى لا تُحجب نافذة تسجيل الدخول */
  const m=document.createElement('div');m.className='modal';
  m.innerHTML='<div class="mb gcm"><h3>📇 البحث في جهات اتصال جوجل</h3><div data-body></div><div class="bar fbar" style="margin-top:12px"><button type="button" class="btn o" data-a="x">إغلاق</button></div></div>';
  document.body.appendChild(m);
  const body=m.querySelector('[data-body]');
  let shown=[];
  const used=()=>{try{return localStorage.getItem(FLAG)==='1'}catch(e){return false}};

  /* كتابة البحث لا تُعدّ «بيانات غير محفوظة» في حماية النوافذ الموجودة في النظام */
  const clean=()=>{m.dataset.dirty=''};
  m.addEventListener('input',e=>{clean();if(e.target.matches&&e.target.matches('[data-q]'))paint()});
  m.addEventListener('change',clean);
  m.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('[data-q]')){e.preventDefault();if(shown.length===1){pick(inp,shown[0]);m.remove()}}});
  m.addEventListener('mousedown',e=>{if(e.target===m)clean()});

  function showConnect(msg){
    body.innerHTML='<div class="note">اربط حساب جوجل للبحث في جهات الاتصال. يُطلب إذن <b>قراءة</b> جهات الاتصال فقط، ولا يُحفظ شيء منها في النظام؛ تبقى في ذاكرة الصفحة وحدها.</div>'
      +'<div class="bar"><button type="button" class="btn" data-a="conn">🔗 '+(used()?'تسجيل الدخول بحساب جوجل':'ربط حساب جوجل')+'</button></div>'
      +(msg?'<div class="gcerr">'+E(msg)+'</div>':'');
  }
  function showSearch(){
    body.innerHTML='<div class="gcacct"><span>الحساب: <b dir="ltr" data-acct>'+E(acct||'…')+'</b></span>'
      +'<button type="button" class="btn o s" data-a="sw">تبديل الحساب</button>'
      +'<button type="button" class="btn o s" data-a="re">↻ تحديث</button>'
      +'<button type="button" class="btn o s" data-a="off">فصل</button></div>'
      +'<input type="search" data-q placeholder="ابحث بالاسم أو بالرقم…" autocomplete="off">'
      +'<div class="gcst" data-st></div><div class="gcl" data-l style="display:none"></div>';
    body.querySelector('[data-q]').focus();
  }
  function paint(){
    const q=body.querySelector('[data-q]'),st=body.querySelector('[data-st]'),l=body.querySelector('[data-l]');
    if(!q||!contacts)return;
    const r=search(q.value);
    shown=r.list.slice(0,LIM);
    st.textContent=r.all?('تم تحميل '+contacts.length+' رقم — اكتب اسمًا أو رقمًا للبحث')
      :!r.list.length?'لا توجد نتائج مطابقة'
      :r.list.length+' نتيجة'+(r.list.length>LIM?' — يظهر أول '+LIM+'، أضف حروفًا أو أرقامًا لتضييق البحث':'');
    l.style.display=shown.length?'':'none';
    l.innerHTML=shown.map((c,i)=>'<button type="button" class="gcr" data-i="'+i+'"><span><b>'+E(c.name||'(بدون اسم)')+'</b>'+(c.tl?'<small>'+E(c.tl)+'</small>':'')+'</span><span class="gcn">'+E(c.p)+'</span></button>').join('');
  }
  function fail(e){if(e&&e.message==='EXPIRED')tok=null;showConnect(errText(e))}
  async function enter(){
    if(!valid())return showConnect();
    showSearch();
    if(!contacts){
      body.querySelector('[data-st]').textContent='جارٍ تحميل جهات الاتصال…';
      try{await loadContacts()}catch(e){if(m.isConnected)fail(e);return}
    }
    if(!m.isConnected)return;
    paint();
    if(!acct)getAcct().then(a=>{acct=a;const b=m.querySelector('[data-acct]');if(b&&a)b.textContent=a});
  }

  m.addEventListener('click',async ev=>{
    if(ev.target===m){m.remove();return}
    const b=ev.target.closest('[data-a],[data-i]');
    if(!b||!m.contains(b))return;
    if(b.dataset.i!==undefined){pick(inp,shown[+b.dataset.i]);m.remove();return}
    const a=b.dataset.a;
    if(a==='x'){m.remove();return}
    if(a==='conn'||a==='sw'){
      try{
        if(a==='sw'){contacts=null;acct=''}
        await token(a==='sw'?'select_account':'');
        if(m.isConnected)await enter();
      }catch(e){if(m.isConnected)showConnect(errText(e))}
    }else if(a==='re'){contacts=null;enter()}
    else if(a==='off'){
      const t=tok;tok=null;tokExp=0;contacts=null;acct='';
      try{localStorage.removeItem(FLAG)}catch(e){}
      try{if(t&&window.google)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}
      showConnect();
    }
  });

  enter();
}

/* ---------- يُستدعى من openForm عند فتح نموذج عميل (إضافة أو تعديل) ---------- */
window.gcAttach=function(root){
  ['phone','phone2'].forEach(n=>{
    const i=root.querySelector('input[name="'+n+'"]');
    if(!i||i.dataset.gc)return;
    i.dataset.gc='1';
    const w=document.createElement('div');w.className='gcw';
    i.before(w);w.appendChild(i);
    const b=document.createElement('button');
    b.type='button';b.className='btn o gcb';b.textContent='📇 جوجل';
    b.title='بحث في جهات اتصال جوجل (بالاسم أو بالرقم)';
    b.setAttribute('aria-label','بحث في جهات اتصال جوجل');
    b.addEventListener('pointerenter',()=>loadGIS().catch(()=>{}));
    b.onclick=()=>openSearch(i);
    w.appendChild(b);
  });
};
})();

/* متحكّم موحّد للقائمة الجانبية: حالة + ARIA + inert + قفل التمرير + إدارة التركيز + حبس Tab */
(function(){
var MQ=window.matchMedia('(max-width:800px)');
function init(){
var s=document.getElementById('side'),b=document.getElementById('mnavBtn'),mw=document.getElementById('mw'),x=document.getElementById('sclose');
if(!s||!b)return;
var de=document.documentElement,was=false,ret=null;
var FOC='a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
function lock(){return s.classList.contains('open')&&MQ.matches}
function sync(){
var o=s.classList.contains('open'),m=MQ.matches,l=o&&m;
b.setAttribute('aria-expanded',o?'true':'false');
b.setAttribute('aria-label',o?'إغلاق القائمة':'فتح القائمة');
de.classList.toggle('sbo',l);document.body.classList.toggle('sbo',l);
if(mw&&'inert' in mw)mw.inert=l;
if(l){s.setAttribute('role','dialog');s.setAttribute('aria-modal','true')}else{s.removeAttribute('role');s.removeAttribute('aria-modal')}
if(o===was)return;was=o;
if(o){ret=document.activeElement;if(window.__sideUser&&m&&x){try{x.focus({preventScroll:true})}catch(e){}}window.__sideUser=0}
else{var a=document.activeElement;
if(ret&&ret!==document.body&&!s.contains(ret)&&document.contains(ret)&&(!a||a===document.body||s.contains(a))){try{ret.focus({preventScroll:true})}catch(e){}}
ret=null}}
try{new MutationObserver(sync).observe(s,{attributes:true,attributeFilter:['class']})}catch(e){}
function onMQ(){if(!MQ.matches)s.classList.remove('open');sync()}
if(MQ.addEventListener)MQ.addEventListener('change',onMQ);else MQ.addListener(onMQ);
/* حبس Tab داخل القائمة أثناء فتحها على الموبايل */
s.addEventListener('keydown',function(e){
if(e.key!=='Tab'||!lock())return;
var f=[].filter.call(s.querySelectorAll(FOC),function(n){return n.offsetParent!==null});if(!f.length)return;
var a=f[0],z=f[f.length-1],c=document.activeElement;
if(e.shiftKey&&(c===a||c===s)){e.preventDefault();z.focus()}else if(!e.shiftKey&&c===z){e.preventDefault();a.focus()}});
/* احتياط لـ iOS القديم: منع تمرير الخلفية باللمس (html.sbo يكفي في المتصفحات الحديثة) */
document.addEventListener('touchmove',function(e){
if(!lock()||!e.cancelable)return;
var t=e.target;if(t&&t.closest&&t.closest('#side')&&s.scrollHeight>s.clientHeight+1)return;
e.preventDefault()},{passive:false});
sync()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

(function(){let q=0;function wrap(){q=0;document.querySelectorAll('main table,#mw table').forEach(t=>{if(t.closest('.tw,.kbdoc,.nowrap-tbl'))return;const w=document.createElement('div');w.className='tw';t.parentNode.insertBefore(w,t);w.appendChild(t)})}
function card(){document.querySelectorAll('.tw>table:not([class])').forEach(t=>{if(t.dataset.kbc)return;const hs=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());t.dataset.kbc='1';if(hs.length<3)return;t.classList.add('kbcard');t.querySelectorAll('tbody tr').forEach(r=>{const c=[...r.children];if(c.some(td=>td.colSpan>1))return;c.forEach((td,i)=>td.setAttribute('data-label',hs[i]||''))})})}
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{wrap();card()})}).observe(document.body,{childList:true,subtree:true});wrap();card()})();

/* سحب القائمة الجانبية (RTL): فتح من الحافة اليمنى بالسحب لليسار، وإغلاق بالسحب لليمين — للهاتف فقط (≤800px) */
(function(){
function init(){
var s=document.getElementById('side'),bk=document.getElementById('sbBack');
if(!s||!bk)return;
var edge=document.createElement('div');edge.id='sbEdge';edge.setAttribute('aria-hidden','true');
bk.parentNode.insertBefore(edge,bk.nextSibling);
var EDGE=44,LOCK=6,st=null,busy=false,raf=0,timer=0;
var mob=function(){return window.innerWidth<=800};
var W=function(){return s.offsetWidth||Math.min(280,window.innerWidth*.85)};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
function paint(){raf=0;if(!st||!st.lock)return;
s.style.transform='translateX('+st.off+'px)';
bk.style.opacity=clamp(1-st.off/st.w,0,1).toFixed(3);
s.style.boxShadow=st.off>=st.w-1?'none':''}
function clean(open){
s.style.transition='none';bk.style.transition='none';
s.style.transform='';bk.style.opacity='';s.style.boxShadow='';
if(open)s.classList.add('open');else s.classList.remove('open');
void s.offsetWidth;
s.style.transition='';bk.style.transition='';busy=false}
function settle(off,w,open,v){
busy=true;
s.style.transform='translateX('+off+'px)';
bk.style.opacity=clamp(1-off/w,0,1).toFixed(3);
void s.offsetWidth;
var dist=Math.abs((open?0:w*1.1)-off),dur=open?clamp(Math.round(dist/Math.max(Math.abs(v),.6)),320,520):clamp(Math.round(dist/Math.max(Math.abs(v),.9)),200,320);
s.style.transition='transform '+dur+'ms cubic-bezier(.22,1,.36,1)';
bk.style.transition='opacity '+dur+'ms linear';
s.style.boxShadow='';
s.style.transform=open?'translateX(0px)':'translateX(110%)';
bk.style.opacity=open?'1':'0';
clearTimeout(timer);timer=setTimeout(function(){clean(open)},dur+40)}
function start(e){
st=null;
if(busy||!mob()||e.touches.length!==1)return;
if(document.querySelector('.modal'))return;
var t=e.touches[0],tg=e.target,o=s.classList.contains('open');
if(o){if(!(s.contains(tg)||tg===bk))return}
else if(t.clientX<window.innerWidth-EDGE)return;
if(tg.closest&&tg.closest('input[type=range]'))return;
st={x:t.clientX,y:t.clientY,open:o,lock:0,w:W(),off:o?0:W(),x0:0,pts:[{x:t.clientX,t:e.timeStamp}]}}
function move(e){
if(!st)return;
var t=e.touches[0],dx=t.clientX-st.x,dy=t.clientY-st.y;
if(!st.lock){
if(Math.abs(dx)<LOCK&&Math.abs(dy)<LOCK)return;
if(Math.abs(dy)>Math.abs(dx)*1.4||(st.open?dx<0:dx>0)){st=null;return}
st.lock=1;st.x0=t.clientX;
s.style.transition='none';bk.style.transition='none';
if(!st.open){s.style.transform='translateX('+st.w+'px)';bk.style.opacity='0';s.style.boxShadow='none';s.classList.add('open')}}
if(e.cancelable)e.preventDefault();
st.off=clamp((st.open?0:st.w)+(t.clientX-st.x0),0,st.w);
var ts=e.timeStamp;st.pts.push({x:t.clientX,t:ts});
while(st.pts.length>2&&ts-st.pts[0].t>100)st.pts.shift();
if(!raf)raf=requestAnimationFrame(paint)}
function end(e){
if(!st)return;
var d=st;st=null;
if(!d.lock)return;
if(raf){cancelAnimationFrame(raf);raf=0}
var p=d.pts,v=0;
if(p.length>1){var a=p[0],b=p[p.length-1],dt=b.t-a.t;if(dt>0&&e.timeStamp-b.t<80)v=(b.x-a.x)/dt}
settle(d.off,d.w,Math.abs(v)>.35?v<0:d.off<d.w/2,v)}
function cancel(){
if(!st)return;
var d=st;st=null;
if(!d.lock)return;
if(raf){cancelAnimationFrame(raf);raf=0}
settle(d.off,d.w,d.off<d.w/2,0)}
document.addEventListener('touchstart',start,{passive:true});
document.addEventListener('touchmove',move,{passive:false});
document.addEventListener('touchend',end,{passive:true});
document.addEventListener('touchcancel',cancel,{passive:true});
window.addEventListener('resize',function(){
if(mob())return;
clearTimeout(timer);st=null;busy=false;
s.style.transition='';s.style.transform='';s.style.boxShadow='';bk.style.transition='';bk.style.opacity=''})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()})();

(function(){
var LS=function(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}};
var mob=function(){return window.innerWidth<=800};
function init(){
var side=document.getElementById('side'),navEl=document.getElementById('nav'),mainEl=document.getElementById('main');
/* ===== 1) طي/توسيع القائمة على الكمبيوتر ===== */
if(side){
var tg=document.createElement('button');tg.type='button';tg.id='sbtg';tg.className='sbtg';tg.setAttribute('aria-label','طي أو توسيع القائمة');tg.title='طي / توسيع القائمة';tg.textContent='⇔';
var lg=side.querySelector('.logo');side.insertBefore(tg,lg||side.firstChild);
function setC(c){document.body.classList.toggle('sbc',c);tg.setAttribute('aria-pressed',c?'true':'false');LS('kb_sbc',c?'1':'0')}
document.body.classList.toggle('sbc',LS('kb_sbc')==='1');
tg.addEventListener('click',function(){setC(!document.body.classList.contains('sbc'))})}
/* تلميحات الأزرار + حفظ آخر صفحة */
var NAVK=['dash','clients','cases','sessions','calendar','tasks','fin','reports','alerts'];
function decorate(){
if(navEl)navEl.querySelectorAll('button').forEach(function(b){var t=(b.textContent||'').replace(/\s*\(\d+\)\s*$/,'').trim();if(b.title!==t)b.title=t});
document.querySelectorAll('#main .top .btn.gd').forEach(function(b){if(!b.title&&/openForm/.test(b.getAttribute('onclick')||''))b.title='إضافة جديد — اختصار: N'});
try{var p=String(page).split(':')[0];if(NAVK.indexOf(p)>-1&&LS('kb_lastpage')!==p)LS('kb_lastpage',p)}catch(e){}}
if(navEl){try{new MutationObserver(decorate).observe(navEl,{childList:true})}catch(e){}}
var dq=0;if(mainEl){try{new MutationObserver(function(){if(dq)return;dq=requestAnimationFrame(function(){dq=0;decorate();stk()})}).observe(mainEl,{childList:true,subtree:true})}catch(e){}}
decorate();
/* استعادة آخر صفحة بعد تحميل البيانات (مرة واحدة) */
var last=LS('kb_lastpage');
if(last&&NAVK.indexOf(last)>-1&&last!=='dash'){var n=0,iv=setInterval(function(){n++;try{if(ready){clearInterval(iv);if(page==='dash'&&!document.querySelector('.modal'))go(last)}}catch(e){}if(n>50)clearInterval(iv)},400)}
/* ===== 2) تثبيت رؤوس الجداول (الكمبيوتر) ===== */
var raf=0;
function stk(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;
var g=document.getElementById('gsb');if(g)document.documentElement.style.setProperty('--gsbh',(g.offsetHeight||58)+'px');
document.querySelectorAll('#main .tw').forEach(function(w){
if(mob()){w.classList.remove('kbst');return}
var t=w.querySelector(':scope>table');if(!t||!t.tHead||w.closest('.cc')){w.classList.remove('kbst');return}
w.classList.remove('kbst');var fits=t.scrollWidth<=w.clientWidth+1;if(fits)w.classList.add('kbst')})})}
window.addEventListener('resize',stk);stk();
/* ===== 3) اختصارات لوحة المفاتيح ===== */
document.addEventListener('keydown',function(e){
var el=document.activeElement||{},tn=el.tagName||'',ed=/INPUT|TEXTAREA|SELECT/.test(tn)||el.isContentEditable;
var modal=document.querySelector('.modal');
if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.code==='KeyS'||e.key==='s'||e.key==='S')){
var f=modal?modal.querySelector('form'):null;
if(f){e.preventDefault();if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));return}
var sb=[].slice.call(document.querySelectorAll('#main button')).filter(function(b){return !b.disabled&&/^\s*(💾\s*)?حفظ(\s|$)/.test(b.textContent)&&b.offsetParent})[0];
if(sb&&!modal){e.preventDefault();sb.click()}
return}
if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||ed||modal)return;
if(e.code==='KeyN'||e.key==='n'||e.key==='N'||e.key==='ى'){
var ab=[].slice.call(document.querySelectorAll('#main .top .btn.gd')).filter(function(b){return /openForm/.test(b.getAttribute('onclick')||'')})[0];
if(ab){e.preventDefault();ab.click()}}});
/* ===== 4) سحب ترويسة النافذة المنبثقة للأسفل لإغلاقها (الموبايل) ===== */
var d=null;
document.addEventListener('touchstart',function(e){
d=null;if(!mob()||e.touches.length!==1)return;
var mb=e.target.closest&&e.target.closest('.modal>.mb');if(!mb||mb.scrollTop>0)return;
if(e.target.closest('input,textarea,select,button,a,label'))return;
var r=mb.getBoundingClientRect(),t=e.touches[0];if(t.clientY-r.top>56)return;
d={mb:mb,m:mb.parentNode,x:t.clientX,y:t.clientY,lock:0,dy:0,lt:Date.now(),ly:t.clientY,v:0}},{passive:true});
document.addEventListener('touchmove',function(e){
if(!d)return;var t=e.touches[0],dx=t.clientX-d.x,dy=t.clientY-d.y;
if(!d.lock){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;if(dy<=0||Math.abs(dx)>Math.abs(dy)){d=null;return}d.lock=1;d.mb.style.transition='none';d.mb.style.animation='none'}
if(e.cancelable)e.preventDefault();
var now=Date.now(),dt=now-d.lt;if(dt>0)d.v=(t.clientY-d.ly)/dt;d.ly=t.clientY;d.lt=now;
d.dy=Math.max(0,dy);d.mb.style.transform='translateY('+d.dy+'px)';d.m.style.opacity=String(Math.max(.3,1-d.dy/400))},{passive:false});
function fin(){
if(!d)return;var x=d;d=null;if(!x.lock)return;
var go2=x.dy>110||x.v>.5;
x.mb.style.transition='transform .18s ease';x.mb.style.transform='';x.m.style.opacity='';
setTimeout(function(){x.mb.style.transition='';x.mb.style.animation=''},200);
if(go2)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))}
document.addEventListener('touchend',fin,{passive:true});
document.addEventListener('touchcancel',fin,{passive:true});
/* ===== 5) لوحة المفاتيح المناسبة على الموبايل ===== */
function kb(){
document.querySelectorAll('input[name=phone],input[name=phone2]').forEach(function(i){if(!i.inputMode)i.inputMode='tel'});
document.querySelectorAll('input[name=nid]').forEach(function(i){if(!i.inputMode)i.inputMode='numeric'});
document.querySelectorAll('input[type=number]').forEach(function(i){if(!i.inputMode)i.inputMode='decimal'});
document.querySelectorAll('#ff input:not([type=date]):not([type=checkbox]):not([type=radio])').forEach(function(i){if(!i.enterKeyHint)i.enterKeyHint='next'});
var gs=document.getElementById('gs');if(gs&&!gs.enterKeyHint)gs.enterKeyHint='search'}
var kq=0;try{new MutationObserver(function(){if(kq)return;kq=requestAnimationFrame(function(){kq=0;kb()})}).observe(document.body,{childList:true,subtree:true})}catch(e){}
kb()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init()})();

/* ===== KB-ADD-B: الملخص الأسبوعي للمكتب (آخر ٧ أيام + الأيام ٧ القادمة) ===== */
function wkData(){const a=d(-6),t=today,z=d(7),inR=x=>!!x&&x>=a&&x<=t,sum=(arr,f)=>arr.reduce((s,x)=>s+(+f(x)||0),0);
const held=S.sessions.filter(s=>s.done&&inR(s.date)).sort(byDate),lost=S.sessions.filter(s=>!s.done&&s.date<t).sort(byDate),
up=S.sessions.filter(s=>!s.done&&s.date>=t&&s.date<=z).sort(byDate),pays=S.pays.filter(p=>inR(p.date)),exps=S.exps.filter(e=>inR(e.date));
return{a,t,z,held,lost,up,pays,exps,rev:sum(pays,p=>p.amt),exO:sum(exps.filter(e=>e.kind=='مصروف للمكتب'),e=>e.amt),exC:sum(exps.filter(e=>e.kind!='مصروف للمكتب'),e=>e.amt),
nCl:S.clients.filter(c=>inR(c.reg)).length,nCs:S.cases.filter(k=>inR(k.reg)).length,
odT:overdue(),upT:S.tasks.filter(x=>x.status!='منجزة'&&x.due>=t&&x.due<=z).sort((p,q)=>p.due>q.due?1:p.due<q.due?-1:0),
dl:dlSoon(7),inst:instSoon(7),docs:docSoon(7),rem:fin().rem}}
const wkIn=n=>n<0?'متأخر '+(-n)+' يوم':n==0?'اليوم':n==1?'غدًا':'بعد '+n+' أيام';
const wkCli=s=>cl((S.cases.find(c=>c.id==s.caseId)||{}).client);
const wkOwn=x=>x.ent=='clients'?(x.r.name||'—'):((x.r.no||'')+'/'+(x.r.year||''));
function wkText(w){const L=[];L.push('📊 ملخص '+((CFG.office&&CFG.office.name)||'المكتب'));L.push('من '+w.a+' إلى '+w.t+' — والقادم حتى '+w.z);L.push('');
L.push('■ الأسبوع الماضي');L.push('• جلسات سُجّلت نتيجتها: '+w.held.length);L.push('• جلسات مرّت دون تسجيل نتيجة: '+w.lost.length);
L.push('• التحصيلات: '+mt(w.rev)+' ('+w.pays.length+' دفعة)');L.push('• مصروفات المكتب: '+mt(w.exO)+' | نيابة عن العملاء: '+mt(w.exC));
L.push('• عملاء جدد: '+w.nCl+' | قضايا جديدة: '+w.nCs);L.push('');
L.push('■ الجلسات القادمة');if(w.up.length)w.up.forEach(s=>L.push('• '+s.date+' — '+cs(s.caseId)+' ('+wkCli(s)+')'+(s.req?' — '+s.req:'')));else L.push('• لا توجد جلسات');L.push('');
const T=w.odT.concat(w.upT);L.push('■ المهام');if(T.length)T.forEach(t=>L.push('• '+(t.title||'')+' — '+t.due+' ('+wkIn(dayDiff(t.due))+')'));else L.push('• لا توجد مهام مستحقة');
if(w.dl.length){L.push('');L.push('■ مواعيد قانونية قريبة');w.dl.forEach(x=>L.push('• '+(x.type||'ميعاد')+' — '+cs(x.k.id)+' — '+x.end+' ('+wkIn(dayDiff(x.end))+')'))}
if(w.inst.length){L.push('');L.push('■ أقساط مستحقة');w.inst.forEach(x=>L.push('• '+cs(x.k.id)+' — '+x.due+' — '+mt(x.amt)))}
if(w.docs.length){L.push('');L.push('■ مستندات / توكيلات تنتهي قريبًا');w.docs.forEach(x=>L.push('• '+(x.name||'مستند')+' — '+wkOwn(x)+' — '+x.exp))}
L.push('');L.push('إجمالي المتبقي من الأتعاب: '+mt(w.rem));return L.join('\n')}
const wkRow=to=>to?`<tr class="k" onclick="go('${to}')">`:'<tr>';
let WK='';
function wkOpen(k){if(k=='fin'){go('fin');return}const list=k=='pays'||k=='exps'||k=='new';if(list){WK=WK==k?'':k;render();if(!WK)return}
const e=document.getElementById(list?'wk-list':'wk-'+k);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}
function wkPanel(w){const inR=x=>!!x&&x>=w.a&&x<=w.t,cli=id=>{const k=S.cases.find(c=>c.id==id);return k?cl(k.client):''},to=id=>S.cases.some(c=>c.id==id)?'case:'+id:'';
const box=(t,h)=>`<div class="card" id="wk-list"><h3>${t}</h3>${h}</div>`,cell=a=>a.map(x=>`<td>${esc(x)}</td>`).join('');
if(WK=='pays'&&w.pays.length)return box('تحصيلات الأسبوع',tbl(['التاريخ','العميل','القضية','المبلغ'],[...w.pays].sort(byDate).map(p=>`${wkRow(to(p.caseId))}${cell([p.date,cli(p.caseId),p.caseId?cs(p.caseId):''])}<td>${money(p.amt)}</td></tr>`)));
if(WK=='exps'&&w.exps.length)return box('مصروفات الأسبوع',tbl(['التاريخ','النوع','القضية','المبلغ'],[...w.exps].sort(byDate).map(x=>`${wkRow(to(x.caseId))}${cell([x.date,x.cat||x.kind,x.caseId?cs(x.caseId):''])}<td>${money(x.amt)}</td></tr>`)));
if(WK=='new'&&w.nCl+w.nCs)return box('العملاء والقضايا الجديدة',tbl(['تاريخ الإضافة','النوع','الاسم / القضية'],S.clients.filter(c=>inR(c.reg)).map(c=>`${wkRow('client:'+c.id)}${cell([c.reg,'عميل',c.name])}</tr>`).concat(S.cases.filter(k=>inR(k.reg)).map(k=>`${wkRow('case:'+k.id)}${cell([k.reg,'قضية',cs(k.id)])}</tr>`))));
return ''}
P.weekly=function(){const w=wkData();
const st=(l,v,bad,n,key)=>`<div class="stat${bad?' bad':''}"${n?` role="button" tabindex="0" onclick="wkOpen('${key}')" onkeydown="if(event.key=='Enter')this.click()"`:' style="cursor:default"'}><small>${l}</small><b>${v}</b></div>`;
const sessT=(a,res)=>tbl(['التاريخ','العميل','القضية',res?'القرار':'المطلوب'],a.map(s=>`<tr${S.cases.some(c=>c.id==s.caseId)?` class="k" onclick="go('case:${s.caseId}')"`:''}><td>${esc(s.date)}</td><td>${esc(wkCli(s))}</td><td>${esc(cs(s.caseId))}</td><td>${esc(res?(s.result||''):(s.req||''))}</td></tr>`));
const T=w.odT.concat(w.upT);
let h=head('ملخص أسبوعي','',`<button class="btn o" onclick="wkCopy()">📋 نسخ كنص</button><button class="btn gd" onclick="wkWa()">💬 إرسال واتساب</button>`);
h+=`<div class="note">الأسبوع الماضي: من ${esc(w.a)} إلى ${esc(w.t)} — والقادم: حتى ${esc(w.z)}.</div>`;
h+=`<div class="grid">${st('جلسات سُجّلت نتيجتها',w.held.length,0,w.held.length,'held')}${st('تحصيلات الأسبوع',money(w.rev),0,w.pays.length,'pays')}${st('مصروفات الأسبوع',money(w.exO+w.exC),0,w.exps.length,'exps')}${st('عملاء / قضايا جديدة',w.nCl+' / '+w.nCs,0,w.nCl+w.nCs,'new')}${st('جلسات بلا نتيجة',w.lost.length,w.lost.length,w.lost.length,'lost')}${st('مهام متأخرة',w.odT.length,w.odT.length,w.odT.length,'tasks')}${st('المتبقي من الأتعاب',money(w.rem),0,w.rem,'fin')}</div>`;
h+=wkPanel(w);
h+=`<div class="card"><h3>⌛ الجلسات القادمة (${w.up.length})</h3>${w.up.length?sessT(w.up):'<div class="note">لا توجد جلسات في الأيام السبعة القادمة.</div>'}</div>`;
if(w.lost.length)h+=`<div id="wk-lost" class="card al"><h3>⚠ جلسات مرّت دون تسجيل نتيجة (${w.lost.length})</h3>${sessT(w.lost,0)}</div>`;
if(w.held.length)h+=`<div id="wk-held" class="card"><h3>✔ جلسات الأسبوع الماضي (${w.held.length})</h3>${sessT(w.held,1)}</div>`;
if(T.length)h+=`<div id="wk-tasks" class="card"><h3>✔ المهام المتأخرة والمستحقة خلال الأسبوع (${T.length})</h3>${tbl(['المهمة','العميل','الاستحقاق','الأولوية'],T.map(t=>`${wkRow(S.cases.some(c=>c.id==t.caseId)?'case:'+t.caseId:S.clients.some(c=>c.id==t.client)?'client:'+t.client:'')}<td>${esc(t.title)}</td><td>${esc(cl(t.client))}</td><td>${esc(t.due)} ${badge(t.due<today?'متأخرة':'قادمة')}</td><td>${badge(t.pri||'متوسطة')}</td></tr>`))}</div>`;
if(w.dl.length)h+=`<div class="card"><h3>⚖ مواعيد قانونية قريبة (${w.dl.length})</h3>${tbl(['الميعاد','القضية','ينتهي','المتبقي'],w.dl.map(x=>`${wkRow('case:'+x.k.id)}<td>${esc(x.type)}</td><td>${esc(cs(x.k.id))}</td><td>${esc(x.end)}</td><td>${badge(dayDiff(x.end)<0?'متأخرة':'قادمة')} ${esc(wkIn(dayDiff(x.end)))}</td></tr>`))}</div>`;
if(w.inst.length)h+=`<div class="card"><h3>₤ أقساط مستحقة (${w.inst.length})</h3>${tbl(['القضية','الاستحقاق','المبلغ','المتبقي'],w.inst.map(x=>`${wkRow('case:'+x.k.id)}<td>${esc(cs(x.k.id))}</td><td>${esc(x.due)}</td><td>${money(x.amt)}</td><td>${esc(wkIn(dayDiff(x.due)))}</td></tr>`))}</div>`;
if(w.docs.length)h+=`<div class="card"><h3>🗄 مستندات / توكيلات تنتهي قريبًا (${w.docs.length})</h3>${tbl(['المستند','يخص','ينتهي','المتبقي'],w.docs.map(x=>`${wkRow((x.ent=='clients'?'client:':'case:')+x.r.id)}<td>${esc(x.name)}</td><td>${esc(wkOwn(x))}</td><td>${esc(x.exp)}</td><td>${esc(wkIn(dayDiff(x.exp)))}</td></tr>`))}</div>`;
return h};
function wkCopy(){const t=wkText(wkData());
const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();status(ok?'تم نسخ الملخص ✓':'تعذّر النسخ',!ok)};
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>status('تم نسخ الملخص ✓')).catch(fb);else fb()}
function wkWa(){window.open('https://wa.me/?text='+encodeURIComponent(wkText(wkData())),'_blank','noopener')}
