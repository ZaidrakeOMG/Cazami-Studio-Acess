import type { APIRoute } from 'astro';
export const prerender=false;
const assets='https://inv-boda-kyj-c26.netlify.app/assets/';
export const GET:APIRoute=async({url})=>{
 const choice=url.searchParams.get('foto')==='2'?'2':'1';
 try{
  const response=await fetch(assets+'pareja-'+choice+'.webp',{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))return new Response('Fotografía no disponible',{status:502});
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength>12*1024*1024)return new Response('Fotografía demasiado grande',{status:502});
  return new Response(bytes,{headers:{'Content-Type':response.headers.get('content-type')!,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Fotografía no disponible',{status:502});}
};
