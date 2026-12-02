import type {APIRoute} from 'astro';
import {createClient} from '@supabase/supabase-js';
import {createHash,timingSafeEqual} from 'node:crypto';
export const prerender=false;
const folio='C-26';
const accessHash='dd9d16476a1afcc6ee9e4b5c3f6dbe16fe20639bf68a52e92925a26c97e1d7fc';
const columns='id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export const POST:APIRoute=async({request,url})=>{
 const origin=request.headers.get('origin');
 if(origin&&origin!==url.origin)return json({error:'Origen no autorizado.'},403);
 const token=request.headers.get('x-event-access')||'';
 if(!/^[A-Za-z0-9_-]{43}$/.test(token)||!timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(accessHash,'hex')))return json({error:'Enlace privado no autorizado.'},401);
 const dbUrl=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.SUPABASE_SECRET_KEY;
 if(!dbUrl||!key)return json({error:'Servicio no configurado.'},503);
 const db=createClient(dbUrl,key,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const body=await request.json();
  if(!body||typeof body!=='object')return json({error:'Solicitud inválida.'},400);
  let result;
  switch(body.action){
   case 'authorize':return json({data:true});
   case 'event':
    result=await db.from('cazami_rsvp_events').select('folio,event_name,event_date,venue,invitation_url,preview_url').eq('folio',folio).maybeSingle();break;
   case 'list':{
    const start=body.start;
    if(!Number.isSafeInteger(start)||start<0||start>1000000)return json({error:'Página inválida.'},400);
    result=await db.from('cazami_rsvp_passes').select(columns).eq('folio',folio).order('pass_number').range(start,start+499);break;}
   case 'create':{
    const guest=typeof body.guest==='string'?body.guest.trim():'',capacity=body.capacity,photo=body.photo;
    if(!guest||guest.length>160||!Number.isInteger(capacity)||capacity<1||capacity>1000||![1,2].includes(photo))return json({error:'Datos del pase inválidos.'},400);
    result=await db.from('cazami_rsvp_passes').insert({folio,guest_name:guest,capacity,photo_choice:photo}).select(columns).single();break;}
   case 'photo':
   case 'cancel':{
    if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id))return json({error:'Pase inválido.'},400);
    if(body.action==='photo'&&![1,2].includes(body.photo))return json({error:'Fotografía inválida.'},400);
    const changes=body.action==='cancel'?{active:false}:{photo_choice:body.photo};
    result=await db.from('cazami_rsvp_passes').update(changes).eq('id',body.id).eq('folio',folio).eq('active',true).select('id').maybeSingle();
    if(!result.error&&!result.data)return json({error:'Pase no disponible.'},404);break;}
   default:return json({error:'Acción no permitida.'},400);
  }
  if(result.error)return json({error:'No se pudo completar la operación.'},500);
  return json({data:result.data});
 }catch{return json({error:'No se pudo procesar la solicitud.'},400);}
};
