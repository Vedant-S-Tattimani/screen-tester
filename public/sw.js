// The production build supplies a content version and the exact static asset list.
const version = "development";
const assets = [/* ASSETS */];
const prefix = "screen-tester-pages-";
const cacheName = prefix + version;
const isPage = path => /^\/(en|fr|de|es|hi|ko|ja|pt|pl|it|nl)(\/[a-z0-9-]+)*$/.test(path);
const pageKey = path => path.replace(/\/$/, "") || "/en";

self.addEventListener("install",event=>{
  if(!assets.length) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    for(let i=0;i<assets.length;i+=12) await cache.addAll(assets.slice(i,i+12));
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    for(const key of keys)if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
    await self.clients.claim();
  })());
});
async function save(path) {
  if(!isPage(path))throw Error("Unknown page");
  const cache=await caches.open(cacheName);
  const response=await fetch(path,{cache:"no-cache"});
  if(!response.ok||!response.headers.get("content-type")?.includes("text/html"))throw Error("Page unavailable");
  await cache.put(path,response);
}
self.addEventListener("message",event=>{
  const {type,path}=event.data||{};
  if(!["SAVE","VISIT"].includes(type)||typeof path!=="string")return;
  event.waitUntil(save(pageKey(path)).then(()=>event.ports[0]?.postMessage({ok:true}),()=>event.ports[0]?.postMessage({ok:false})));
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==location.origin||url.searchParams.has("_t"))return;
  if(request.mode==="navigate"){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      const key=pageKey(url.pathname);
      try{
        return await fetch(request);
      }catch{
        const copy=await cache.match(key);
        if(copy)return copy;
        return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><main style="max-width:32rem;margin:15vh auto;padding:1rem;font:18px system-ui"><h1>Page unavailable offline</h1><p>Reconnect to download this page. Open Preferences to find your cached tests.</p><a href="/en">Open saved library</a></main>',{headers:{"Content-Type":"text/html;charset=utf-8"}});
      }
    })());
  }else if(assets.includes(url.pathname)&&!isPage(url.pathname)){
    event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url.pathname))||fetch(request)));
  }
});
