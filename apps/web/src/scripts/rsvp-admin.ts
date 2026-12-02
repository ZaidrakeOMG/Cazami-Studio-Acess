import {createClient} from '@supabase/supabase-js';
import {downloadExcel,downloadPDF} from './rsvp-reports';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const url=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const sb=url&&key?createClient(url,key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,flowType:'implicit'}}):null;
type Event={folio:string,event_name:string,event_date:string,venue:string,invitation_url:string|null,preview_url:string|null};
type Pass={id:string,folio:string,pass_number:number,guest_name:string,capacity:number,confirmed:number|null,confirmed_at:string|null,token:string,active:boolean,photo_choice:1|2};
let events:Event[]=[],passes:Pass[]=[],active:Event|undefined,selected='',seq=0;
const eventForm=$<HTMLFormElement>('eventForm'),create=$<HTMLFormElement>('create'),selector=$<HTMLSelectElement>('event');
function note(t:string){$('notice').textContent=t;}
function val(f:HTMLFormElement,name:string){return String(new FormData(f).get(name)||'').trim();}
function esc(x:unknown){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));}
function status(p:Pass){return !p.active?'Cancelado':p.confirmed===null?'Sin respuesta':p.confirmed===0?'No asistirán':p.confirmed+' asistirán';}
const photoUrl=(choice:number)=>'https://inv-boda-kyj-c26.netlify.app/assets/pareja-'+(choice===2?2:1)+'.webp';
function link(p:Pass){const u=new URL('/pase/'+p.token,location.origin);if(p.folio==='C-26')u.searchParams.set('foto',String(p.photo_choice||1));return u.href;}
function updateSample(){const wedding=active?.folio==='C-26';$('photoPicker').hidden=!wedding;$('sampleHero').hidden=!wedding;$('sampleMonogram').hidden=!wedding;const mono=document.querySelector<HTMLElement>('.sample .mono');if(mono)mono.hidden=!!wedding;const img=$<HTMLImageElement>('samplePhoto');const src=photoUrl(Number(val(create,'photo_choice')));if(wedding&&img.src!==src)img.src=src;}
function message(p:Pass){return 'Tenemos una invitación especial para '+p.guest_name+' · '+active?.event_name+'. Tu pase reserva '+p.capacity+' lugares. Confirma tu asistencia aquí: '+link(p);}
async function authorize(){
 if(!sb){$('gateMessage').textContent='Servicio no configurado.';return false;}
 const {data:{session}}=await sb.auth.getSession();
 if(!session){$('gateMessage').textContent='Inicia sesión para administrar los pases.';return false;}
 const {data,error}=await sb.rpc('cazami_am_i_admin');
 if(error||data!==true){$('gateMessage').textContent='Esta cuenta no está autorizada.';return false;}
 $('gate').hidden=true;$('panel').hidden=false;return true;
}
function fillEvent(e?:Event){eventForm.reset();for(const k of ['folio','event_name','event_date','venue','invitation_url','preview_url']){const input=eventForm.elements.namedItem(k) as HTMLInputElement;input.value=e?String(e[k as keyof Event]||''):'';} (eventForm.elements.namedItem('folio') as HTMLInputElement).readOnly=!!e;}
async function reload(){
 if(!sb)return;
 const {data,error}=await sb.from('cazami_rsvp_events').select('folio,event_name,event_date,venue,invitation_url,preview_url').order('event_date',{ascending:false});
 if(error)throw error;events=(data||[]) as Event[];
 selector.replaceChildren();for(const e of events){const o=new Option(e.folio+' · '+e.event_name,e.folio);selector.add(o);}
 selected=events.some(e=>e.folio==='C-26')?'C-26':'';selector.value=selected;if(!selected)note('El evento C-26 no está disponible.');
 await loadPasses();
}
async function loadPasses(quiet=false){
 if(!sb)return;const ticket=++seq;
 active=events.find(e=>e.folio===selected);if(!quiet){fillEvent(active);$('workspace').hidden=!active;passes=[];render();}
 if(!active)return;
 $('sampleEvent').textContent=active.event_name;
 const mono=document.querySelector<HTMLElement>('.sample .mono');if(mono)mono.textContent=active.folio==='C-26'?'K & J':'CAZAMI';updateSample();
 const rows:Pass[]=[];for(let start=0;;start+=500){const {data,error}=await sb.from('cazami_rsvp_passes').select('id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice').eq('folio',selected).order('pass_number').range(start,start+499);if(ticket!==seq)return;if(error)throw error;rows.push(...(data||[]) as Pass[]);if(!data||data.length<500)break;}
 if(ticket!==seq)return;if(quiet&&JSON.stringify(rows)===JSON.stringify(passes))return;passes=rows;render();
}
function counts(){const a=passes.filter(p=>p.active);return {passes:a.length,capacity:a.reduce((n,p)=>n+p.capacity,0),confirmed:a.reduce((n,p)=>n+(p.confirmed??0),0),pending:a.filter(p=>p.confirmed===null).length};}
function render(){const c=counts();$('passesTotal').textContent=String(c.passes);$('capacityTotal').textContent=String(c.capacity);$('confirmedTotal').textContent=String(c.confirmed);$('pendingTotal').textContent=String(c.pending);
 const q=$<HTMLInputElement>('search').value.toLocaleLowerCase('es-MX').trim(),filter=$<HTMLSelectElement>('filter').value;
 const visible=passes.filter(p=>(p.guest_name+' '+p.folio+' '+p.pass_number).toLocaleLowerCase('es-MX').includes(q)&&(filter==='all'||filter==='cancelled'&&!p.active||p.active&&(filter==='pending'&&p.confirmed===null||filter==='declined'&&p.confirmed===0||filter==='confirmed'&&(p.confirmed??0)>0)));
 $('listCount').textContent=visible.length+' de '+passes.length;
 $('list').innerHTML=visible.length?visible.map(p=>'<article class="pass"><div class="pass-head">'+(p.folio==='C-26'?'<img class="pass-thumb" src="'+photoUrl(p.photo_choice)+'" alt="Portada elegida" loading="lazy">':'')+'<div><small>'+esc(p.folio)+' · PASE '+String(p.pass_number).padStart(3,'0')+'</small><strong>'+esc(p.guest_name)+'</strong></div><span class="pass-count">'+p.capacity+'/'+p.capacity+'</span></div><div class="status">'+esc(status(p))+(p.active&&p.confirmed!==null?' · '+p.confirmed+'/'+p.capacity+' confirmados':'')+'</div>'+(p.folio==='C-26'?'<div class="photo-meta">Portada '+(p.photo_choice===2?'02 · Nuestro para siempre':'01 · Nuestro comienzo')+'</div>':'')+'<div class="actions">'+(p.active?'<button class="secondary" data-act="open" data-id="'+p.id+'">Ver pase</button><button class="secondary" data-act="copy" data-id="'+p.id+'">Copiar pase</button><button data-act="share" data-id="'+p.id+'">Compartir / reenviar</button><button class="secondary" data-act="cancel" data-id="'+p.id+'">Cancelar</button>'+(p.folio==='C-26'?'<button class="secondary design-button" data-act="design" data-id="'+p.id+'">Cambiar a foto '+(p.photo_choice===2?'01':'02')+'</button>':''):'')+'</div></article>').join(''):'<p>No hay pases en esta lista.</p>';
}
function reportData(){const e=active;if(!e)throw Error('Selecciona una fiesta.');const c=counts();const rows=passes.slice().sort((a,b)=>a.guest_name.localeCompare(b.guest_name,'es-MX')||a.pass_number-b.pass_number).map(p=>[String(p.pass_number).padStart(3,'0'),p.guest_name,p.capacity,p.confirmed===null?'':p.confirmed,status(p),p.active?'Activo':'Cancelado']);return {title:e.event_name,folio:e.folio,date:e.event_date,venue:e.venue,summary:'Pases activos: '+c.passes+' | Cupo: '+c.capacity+' | Asistirán: '+c.confirmed+' | Sin respuesta: '+c.pending,headers:['Pase','Invitado / familia','Cupo','Confirmados','Respuesta','Estado'],rows};}
function preview(){const r=reportData();$('reportBody').innerHTML='<small>CAZAMI STUDIO · '+esc(r.folio)+'</small><h2>'+esc(r.title)+'</h2><p>'+esc(r.date+' · '+r.venue)+'</p><p><b>'+esc(r.summary)+'</b></p><table><thead><tr>'+r.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+r.rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';const d=$<HTMLDialogElement>('report');if(!d.open)d.showModal();}
function guard(fn:()=>Promise<void>){return async()=>{try{await fn();}catch(e){note('Error: '+(e instanceof Error?e.message:String((e as any)?.message||e)));}};}
selector.addEventListener('change',guard(async()=>{selected=selector.value;await loadPasses();}));
$('reload').addEventListener('click',guard(async()=>{await reload();note('Lista actualizada.');}));
$('newEvent').addEventListener('click',()=>fillEvent());
eventForm.addEventListener('submit',async e=>{e.preventDefault();if(!sb)return;const b=eventForm.querySelector<HTMLButtonElement>('button:not([type=button])')!;b.disabled=true;await guard(async()=>{const folio=val(eventForm,'folio').toUpperCase();const obj={folio,event_name:val(eventForm,'event_name'),event_date:val(eventForm,'event_date'),venue:val(eventForm,'venue'),invitation_url:val(eventForm,'invitation_url')||null,preview_url:val(eventForm,'preview_url')||null};for(const u of [obj.invitation_url,obj.preview_url])if(u&&new URL(u).protocol!=='https:')throw Error('Usa ligas HTTPS.');const existing=events.some(x=>x.folio===folio);if(existing&&!(eventForm.elements.namedItem('folio') as HTMLInputElement).readOnly)throw Error('El folio ya existe. Selecciónalo para editar.');const {error}=existing?await sb.from('cazami_rsvp_events').update(obj).eq('folio',folio):await sb.from('cazami_rsvp_events').insert(obj);if(error)throw error;selected=folio;await reload();note('Fiesta guardada.');})() ;b.disabled=false;});
create.addEventListener('input',()=>{$('sampleGuest').textContent=val(create,'guest')||'Invitado especial';const n=val(create,'capacity')||'0';$('sampleCapacity').textContent=n+'/'+n;updateSample();});
create.addEventListener('submit',async e=>{e.preventDefault();if(!sb||!active)return;const b=create.querySelector('button')!;b.disabled=true;await guard(async()=>{const n=Number(val(create,'capacity'));if(!Number.isInteger(n)||n<1||n>1000)throw Error('Cantidad inválida.');const {data,error}=await sb.from('cazami_rsvp_passes').insert({folio:selected,guest_name:val(create,'guest'),capacity:n,photo_choice:selected==='C-26'&&val(create,'photo_choice')==='2'?2:1}).select('pass_number').single();if(error)throw error;create.reset();create.dispatchEvent(new Event('input'));await loadPasses();note('Pase '+data.pass_number+' guardado. Ya puedes compartirlo.');})() ;b.disabled=false;});
$('search').addEventListener('input',render);$('filter').addEventListener('change',render);
$('list').addEventListener('click',async ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]'),p=passes.find(x=>x.id===b?.dataset.id);if(!b||!p||!p.active)return;await guard(async()=>{switch(b.dataset.act){case 'open':window.open(link(p),'_blank','noopener,noreferrer');break;case 'copy':await navigator.clipboard.writeText(link(p));note('Liga copiada.');break;case 'share':if(navigator.share){try{await navigator.share({title:active?.event_name,text:message(p).replace(link(p),''),url:link(p)});note('Pase compartido.');}catch(e){if((e as Error).name!=='AbortError')throw e;}}else{await navigator.clipboard.writeText(message(p));note('Mensaje y liga copiados. Puedes pegarlos donde quieras.');}break;case 'design':if(!sb||p.folio!=='C-26')return;{const {error}=await sb.from('cazami_rsvp_passes').update({photo_choice:p.photo_choice===2?1:2}).eq('id',p.id).eq('folio',p.folio);if(error)throw error;await loadPasses(true);note('Portada actualizada. Puedes compartir la nueva vista.');}break;case 'cancel':if(!sb||!confirm('¿Cancelar este pase? Su liga dejará de funcionar.'))return;{const {error}=await sb.from('cazami_rsvp_passes').update({active:false}).eq('id',p.id);if(error)throw error;await loadPasses();note('Pase cancelado.');}break;}})();});
$('preview').addEventListener('click',preview);$('pdf').addEventListener('click',()=>downloadPDF(reportData()));$('excel').addEventListener('click',()=>downloadExcel(reportData()));$('closeReport').addEventListener('click',()=>$<HTMLDialogElement>('report').close());$('printReport').addEventListener('click',()=>window.print());
void guard(async()=>{if(await authorize()){await reload();const sync=()=>{if(active&&!document.hidden)void guard(()=>loadPasses(true))();};window.addEventListener('focus',sync);window.setInterval(sync,15000);}})();
