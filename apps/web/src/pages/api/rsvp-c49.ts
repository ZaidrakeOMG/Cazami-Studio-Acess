import type {APIRoute} from 'astro';
import {isC49Photo} from '../../lib/c49-photos';
import {createClient} from '@supabase/supabase-js';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
export const prerender=false;
const folio='C-49';
const same=(a:string,b:string)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());
const columns='id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export const POST:APIRoute=async({request,url})=>{
 const origin=request.headers.get('origin');
 if(origin!==url.origin)return json({error:'Origen no autorizado.'},403);
 const dbUrl=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.SUPABASE_SECRET_KEY;
 if(!dbUrl||!key)return json({error:'Servicio no configurado.'},503);
 const db=createClient(dbUrl,key,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'Solicitud inválida.'},415);
  const raw=await request.text();
  if(raw.length>4096)return json({error:'Solicitud demasiado grande.'},413);
  const body=JSON.parse(raw);
  if(!body||typeof body!=='object')return json({error:'Solicitud inválida.'},400);
  const pin=import.meta.env.CAZAMI_C49_PIN||process.env.CAZAMI_C49_PIN;
  if(!pin)return json({error:'Acceso del evento no configurado.'},503);
  const sign=(value:string)=>createHmac('sha256',key).update('C-49:'+pin+':'+value).digest('base64url');
  if(body.action==='login'){
   const ip=(request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'unknown').split(',')[0].trim();
   // Scope lockouts to this event, IP and current PIN. A PIN rotation invalidates the old attempt buckets.
   const bucket=createHmac('sha256',key).update('C-49:login:v2:'+pin+':'+ip).digest('hex');
   const limit=await db.rpc('cazami_c26_login_attempt',{p_bucket:bucket});
   if(limit.error)return json({error:'No se pudo verificar el acceso.'},503);
   if(limit.data!==true)return json({error:'Demasiados intentos. Intenta en 15 minutos.'},429);
   if(typeof body.username!=='string'||typeof body.password!=='string'||body.username.length>20||body.password.length>64||body.username.trim().toUpperCase()!=='C-49'||!same(body.password,pin))return json({error:'Usuario o contraseña incorrectos.'},401);
   // Successful authentication clears only this event/IP/PIN bucket. Failed guesses remain limited.
   try { await db.from('cazami_c26_login_limits').delete().eq('bucket',bucket); } catch { /* the cleanup cannot prevent a valid login */ }
   const expiry=String(Date.now()+7*24*60*60*1000);
   return json({data:expiry+'.'+sign(expiry)});
  }
  const token=request.headers.get('x-event-access')||'';
  const parts=token.split('.');
  if(parts.length!==2||!/^\d{13}$/.test(parts[0])||Number(parts[0])<Date.now()||!same(parts[1],sign(parts[0])))return json({error:'Sesión del evento vencida o no autorizada.'},401);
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
    if(!guest||guest.length>160||!Number.isInteger(capacity)||capacity<1||capacity>1000||!isC49Photo(photo))return json({error:'Datos del pase inválidos.'},400);
    result=await db.from('cazami_rsvp_passes').insert({folio,guest_name:guest,capacity,photo_choice:photo}).select(columns).single();break;}
   case 'photo':
   case 'cancel':{
    if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id))return json({error:'Pase inválido.'},400);
    if(body.action==='photo'&&!isC49Photo(body.photo))return json({error:'Fotografía inválida.'},400);
    const changes=body.action==='cancel'?{active:false}:{photo_choice:body.photo};
    result=await db.from('cazami_rsvp_passes').update(changes).eq('id',body.id).eq('folio',folio).eq('active',true).select('id').maybeSingle();
    if(!result.error&&!result.data)return json({error:'Pase no disponible.'},404);break;}
   default:return json({error:'Acción no permitida.'},400);
  }
  if(result.error)return json({error:'No se pudo completar la operación.'},500);
  return json({data:result.data});
 }catch{return json({error:'No se pudo procesar la solicitud.'},400);}
};
