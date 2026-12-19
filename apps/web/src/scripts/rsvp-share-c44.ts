type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=choice===2?2:1;
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la fotografía del pase.'));img.src='/api/c44-photo?foto='+n+'&v=5';});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=font.startsWith('italic ')?'italic '+size+'px '+font.slice(7):size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.capacity===2?2:1);
 if(img.naturalHeight<img.naturalWidth*1.4)throw Error('No se pudo cargar el fondo vertical del pase.');
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1920,one=p.capacity!==2,mid=one?790:455,max=one?490:680;
 ctx.drawImage(img,0,0,W,H);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const draw=(t:string,y:number,size:number,font='Georgia',color='#153b54')=>{ctx.fillStyle=color;fit(ctx,t,max,size,15,font);ctx.fillText(t,mid,y,max);};
 const top=one?98:145;
 draw('MIS XV AÑOS',top,29,'Arial','#205e78');
 draw('Lizeth',top+100,106,'italic Georgia');
 draw('16 · ENERO · 2027',top+176,30,'Arial','#205e78');
 draw('RESERVADO PARA',top+245,25,'Arial','#205e78');
 let nameSize=50,lines:string[]=[];do{ctx.font=nameSize+'px Georgia';lines=wrap(ctx,p.guest_name,max);if(lines.length<=3||nameSize<=20)break;nameSize-=2;}while(nameSize>=20);
 ctx.fillStyle='#153b54';lines.forEach((line,k)=>ctx.fillText(line,mid,top+315+(k-(lines.length-1)/2)*(nameSize+2),max));
 draw(String(p.capacity),top+(one?430:455),one?118:220,'Georgia','#205e78');
 draw(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',top+(one?510:585),27,'Arial','#205e78');
 draw('Jardín Los Arcos · 6:30 p. m.',top+(one?568:643),29);
 draw('Fecha límite de confirmación',top+(one?622:697),25,'Arial','#205e78');
 draw('5 de enero de 2027',top+(one?662:737),32);
 draw('CAZAMI STUDIO'+(p.pass_number?' · C-44 / '+String(p.pass_number).padStart(3,'0'):''),top+(one?715:790),20,'Arial','#205e78');
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.94));
 return new File([blob],'pase-C44-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
}
export function renderPassPreview(guest:string,capacity:1|2){return makeImage({pass:{id:'preview',guest_name:guest,capacity,pass_number:0,photo_choice:capacity},url:'',message:''});}
function clear(){generation++;current=undefined;file=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const jpg=await makeImage(input);if(n!==generation)return;file=jpg;objectUrl=URL.createObjectURL(jpg);
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[jpg]});
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'Comparte la imagen y el enlace juntos o envía el enlace por WhatsApp con su vista previa.':'WhatsApp Web admite el envío del enlace con vista previa. Para enviar el JPG personalizado completo, descárgalo y adjúntalo en el chat, junto al enlace.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');byId('copyPassMessage').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.message);message('Mensaje y enlace copiados. Pégalos en WhatsApp y deja que aparezca la vista previa antes de enviar.');}catch{message('No se pudo copiar. Usa el botón Enviar enlace por WhatsApp.');}});byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],title:'Lizeth · Mis XV años · Pase digital',text:current.message};try{await navigator.share(data);message('El pase se entregó al menú de compartir. Completa el envío en la aplicación seleccionada.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Puedes descargarla y enviarla manualmente.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Lizeth · Mis XV años · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
