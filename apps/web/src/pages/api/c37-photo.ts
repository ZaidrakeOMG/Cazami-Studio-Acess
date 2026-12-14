import type {APIRoute} from 'astro';
export const prerender=false;
export const GET:APIRoute=async({url})=>{
 const asset=url.searchParams.get('asset'),n=url.searchParams.get('foto');
 const name=asset==='seal'?'yamille-tiara.webp':asset==='rose'?'floral-ivory.webp':n==='1'?'asset-3.webp':n==='2'?'asset-4.webp':null;
 if(!name)return new Response('Recurso no disponible',{status:404});
 try{
  const upstream=await fetch('https://inv-yamille-xv-c37.netlify.app/assets/'+name,{redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!upstream.ok||!upstream.headers.get('content-type')?.startsWith('image/'))return new Response('Imagen no disponible',{status:502});
  return new Response(upstream.body,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=3600, s-maxage=86400','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Imagen no disponible',{status:502});}
};