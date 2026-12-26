/* Área do Cliente como app: guarda só a "casca" da página para abrir rápido.
   Nada dos dados (posts, valores, contratos) fica guardado: tudo vem sempre da internet. */
const V='brius-cli-v8';
const CASCA=['/cliente/','/cliente/tarefas.js','/cliente/supa.js','/img/icone-192.png','/img/logo-brius.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CASCA)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==location.origin)return; // API, Drive e fontes: sempre direto da internet
  if(!CASCA.includes(u.pathname)&&r.mode!=='navigate')return;
  // internet primeiro; se estiver sem sinal, abre a última versão guardada
  e.respondWith(fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r.mode==='navigate'?'/cliente/':r,cp))}return res}).catch(()=>caches.match(r.mode==='navigate'?'/cliente/':r)))});

// 🔔 avisos: o servidor manda um toque vazio; aqui buscamos a mensagem e mostramos
const API='https://script.google.com/macros/s/AKfycbxv6WLxKRDICMjAqAGWB8Uu5oZnL-zMWQWgFxdwFTwFRyiFFvH6YV5cxWbDOoV7hOQm/exec';
self.addEventListener('push',e=>{e.waitUntil((async()=>{let ms=[];
  try{const s=await self.registration.pushManager.getSubscription();if(s){const r=await fetch(API+'?acao=push_msgs&e='+encodeURIComponent(s.endpoint));const j=await r.json();ms=j.msgs||[]}}catch(x){}
  if(!ms.length)ms=[{t:'Brius',b:'Tem novidade na sua Área do Cliente.',u:'/cliente/'}];
  for(const m of ms)await self.registration.showNotification(m.t,{body:m.b,icon:'/img/icone-192.png',badge:'/img/icone-192.png',tag:m.id||'brius',data:{u:m.u||'/cliente/'}});
  try{(await clients.matchAll({type:'window',includeUncontrolled:true})).forEach(w=>w.postMessage({tipo:'novidade'}))}catch(x){}})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.u)||'/cliente/';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.indexOf('/cliente/')!==-1&&'focus' in w){return w.focus().then(x=>x.navigate?x.navigate(u):x).catch(()=>clients.openWindow(u))}}return clients.openWindow(u)}))});
