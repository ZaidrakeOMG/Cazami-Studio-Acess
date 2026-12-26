import { C47_RSVP_LABEL } from '../lib/c47-rsvp';
type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
let clipboardPng:Promise<Blob>|undefined;
function canCopyImage(){return typeof ClipboardItem!=='undefined'&&typeof navigator.clipboard?.write==='function';}
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=choice===2?2:1;
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la fotografía del pase.'));img.src='/c47/portada-'+n+'.webp';});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.photo_choice);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1440,mid=W/2;
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#073829');bg.addColorStop(.55,'#10503d');bg.addColorStop(1,'#03251a');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const heroH=690,scale=Math.max(W/img.naturalWidth,heroH/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,heroH);ctx.clip();ctx.drawImage(img,(W-iw)/2,-Math.max(0,ih-heroH)*(p.photo_choice===2?.93:.13),iw,ih);ctx.restore();
 const fade=ctx.createLinearGradient(0,300,0,heroH);fade.addColorStop(0,'#03251a00');fade.addColorStop(1,'#073829');ctx.fillStyle=fade;ctx.fillRect(0,300,W,heroH-300);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f8e7b8';ctx.shadowColor='#000';ctx.shadowBlur=14;ctx.font='25px Arial';ctx.fillText('M I S   X V   A Ñ O S',mid,466);ctx.font='74px Georgia';ctx.fillText('Vianney Lujan',mid,550);ctx.font='24px Arial';ctx.fillText('THE EMERALD EDITION',mid,620);ctx.shadowBlur=0;
 ctx.fillStyle='#d9bc78';ctx.font='24px Arial';ctx.fillText('R E S E R V A D O   P A R A',mid,715);
 let nameSize=58;let names:string[]=[];do{ctx.font=nameSize+'px Georgia';names=wrap(ctx,p.guest_name,860);if(names.length<=3||nameSize<=28)break;nameSize-=2;}while(nameSize>=28);
 ctx.fillStyle='#ffffff';const gap=Math.min(nameSize+5,125/Math.max(1,names.length));names.forEach((name,i)=>ctx.fillText(name,mid,796+(i-(names.length-1)/2)*gap));
 const metal=ctx.createLinearGradient(0,860,W,1050);metal.addColorStop(0,'#987438');metal.addColorStop(.5,'#fff0b8');metal.addColorStop(1,'#ab8548');ctx.fillStyle=metal;ctx.font='124px Georgia';ctx.fillText(String(p.capacity),mid,955);ctx.font='23px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',mid,1040);
 ctx.fillStyle='#f9ebce';ctx.font='34px Georgia';ctx.fillText('Sábado 9 de enero de 2027',mid,1130);ctx.font='28px Georgia';ctx.fillText('Salón Maria Bonita · 9:00 PM',mid,1182);
 ctx.fillStyle='#d6ba84';ctx.font='22px Arial';ctx.fillText('CONFIRMA TU ASISTENCIA HASTA EL',mid,1245);ctx.fillStyle='#f7e4b2';ctx.font='35px Georgia';ctx.fillText(C47_RSVP_LABEL.toLocaleUpperCase('es-MX'),mid,1292);ctx.fillStyle='#d6ba84';ctx.font='18px Arial';ctx.fillText('CAZAMI STUDIO  ·  C-47 / '+String(p.pass_number).padStart(3,'0'),mid,1375);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.92));
 const jpg=new File([blob],'pase-C47-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
 const png=canCopyImage()?new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo copiar la imagen.')),'image/png')):undefined;
 void png?.catch(()=>{});return {jpg,png};
}
function clear(){generation++;current=undefined;file=undefined;clipboardPng=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLTextAreaElement>('shareCaption').value=input.message;byId<HTMLButtonElement>('copyPassImage').disabled=true;byId('copyPassImage').hidden=!canCopyImage();byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const {jpg,png}=await makeImage(input);if(n!==generation)return;file=jpg;clipboardPng=png;objectUrl=URL.createObjectURL(jpg);byId<HTMLButtonElement>('copyPassImage').disabled=!png;
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare({files:[jpg]}));
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'Toca Compartir imagen y enlace y elige WhatsApp. Comprueba que aparezcan la fotografía y el enlace antes de enviarlos.':'Para WhatsApp Web, copia o descarga la imagen, adjúntala al chat y pega el mensaje como descripción.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');
 byId('copyPassImage').addEventListener('click',async()=>{if(!file||!clipboardPng)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':clipboardPng})]);message('Imagen copiada. Pégala en el chat de WhatsApp con Ctrl + V; después copia y pega el mensaje en la descripción de la foto.');}catch{message('El navegador no permitió copiar la imagen. Descarga el JPG y adjúntalo al chat; luego pega el mensaje como descripción.');}});
 byId('copyPassMessage').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.message);message('Mensaje y enlace copiados. Pégalos en la descripción de la imagen.');}catch{const caption=byId<HTMLTextAreaElement>('shareCaption');caption.focus();caption.select();message('Mensaje seleccionado. Cópialo y pégalo en la descripción de la fotografía.');}});
 byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],text:current.message};try{await navigator.share(data);message('Se abrió el menú para compartir la imagen. Selecciona WhatsApp y revisa que el enlace también aparezca en la descripción antes de enviar.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Copia o descarga el JPG y adjúntalo en WhatsApp, con el mensaje como descripción.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Vianney Lujan · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
