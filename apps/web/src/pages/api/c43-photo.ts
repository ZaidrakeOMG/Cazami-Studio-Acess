import type {APIRoute} from 'astro';
export const prerender=false;
const base='https://inv-xv-nahommy-c43.netlify.app/assets/';
export const GET:APIRoute=async({url})=>{
 const asset=url.searchParams.get('asset'),n=url.searchParams.get('foto');
 const name=asset==='seal'?'a11.webp':n==='1'?'a1.webp':n==='2'?'a2.webp':null;
 if(!name)return new Response('Recurso no disponible',{status:404});
 const source=base+name;
 for(let attempt=0;attempt<2;attempt++){
  try{
   const upstream=await fetch(source,{redirect:'follow',signal:AbortSignal.timeout(4500),headers:{Accept:'image/webp,image/*;q=0.9'}});
   if(!upstream.ok||!upstream.headers.get('content-type')?.startsWith('image/'))continue;
   const bytes=await upstream.arrayBuffer();
   if(bytes.byteLength<12)continue;
   const signature=new Uint8Array(bytes);
   if(String.fromCharCode(...signature.slice(0,4))!=='RIFF'||String.fromCharCode(...signature.slice(8,12))!=='WEBP')continue;
   return new Response(bytes,{headers:{'Content-Type':'image/webp','Content-Length':String(bytes.byteLength),'Cache-Control':'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400','X-Content-Type-Options':'nosniff'}});
  }catch{}
 }
 return new Response(null,{status:302,headers:{Location:source,'Cache-Control':'no-store'}});
};
