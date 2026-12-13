/* Trợ Thủ Cân Bằng – service worker
   - Trang (index.html): lấy bản mới qua mạng trước, mất mạng thì dùng bản đã lưu.
   - File âm thanh: lưu lại sau lần nghe đầu, lần sau phát được cả khi mất mạng (hỗ trợ Range cho Safari).
   - Bài cứu hộ và tiếng hướng dẫn thở được tải sẵn ngay khi cài. */
const V='cb-v3';
const CORE=['./','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png'];
const PRE=['voice/b-cuu-hoang.mp3','voice/n-cuu-hoang.mp3','voice/b-cuu-dem.mp3','voice/n-cuu-dem.mp3'].concat([0,1,2,3,4,5,6,7,8,9].map(i=>'voice/s/br-'+i+'.mp3'));
const PAGE='cb-page',AUD='cb-audio',ETC='cb-etc';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(PAGE);await c.addAll(CORE).catch(()=>{});
  const a=await caches.open(AUD);for(const u of PRE){try{if(!(await a.match(u))){const r=await fetch(u);if(r.ok)await a.put(u,r)}}catch(x){}}
})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const keep=[PAGE,AUD,ETC];for(const k of await caches.keys())if(!keep.includes(k))await caches.delete(k);await self.clients.claim()})())});
function rangeResp(full,req){const h=req.headers.get('range');if(!h)return full;return full.arrayBuffer().then(buf=>{const m=/bytes=(\d*)-(\d*)/.exec(h)||[];let s=m[1]?+m[1]:0,end=m[2]?+m[2]:buf.byteLength-1;if(!m[1]&&m[2]){s=Math.max(0,buf.byteLength-(+m[2]));end=buf.byteLength-1}end=Math.min(end,buf.byteLength-1);
  return new Response(buf.slice(s,end+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':full.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+s+'-'+end+'/'+buf.byteLength,'Content-Length':String(end-s+1),'Accept-Ranges':'bytes'}})})}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin&&(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('/index.html'))){
    e.respondWith((async()=>{try{const n=await fetch(r,{cache:'no-store'});if(n.ok){const c=await caches.open(PAGE);c.put('./',n.clone())}return n}catch(x){return (await caches.match('./'))||Response.error()}})());return}
  if(u.origin===location.origin&&u.pathname.endsWith('.mp3')){
    e.respondWith((async()=>{const c=await caches.open(AUD),key=u.pathname.replace(/^.*?\/(voice|sounds)\//,'$1/');let hit=await c.match(key);
      if(!hit){try{const n=await fetch(u.href);if(!n.ok)return n;await c.put(key,n.clone());hit=n}catch(x){return Response.error()}}
      return rangeResp(hit.clone(),r)})());return}
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||(u.origin===location.origin&&/\.(png|json)$/.test(u.pathname))){
    e.respondWith((async()=>{const c=await caches.open(ETC);const hit=await c.match(r);const net=fetch(r).then(n=>{if(n.ok||n.type==='opaque')c.put(r,n.clone());return n}).catch(()=>hit);return hit||net})())}
});
