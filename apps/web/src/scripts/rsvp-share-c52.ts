import {C52_RSVP_LABEL} from '../lib/c52-rsvp';
import {c52Photo,c52PhotoUrl} from '../lib/c52-photos';
type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:number};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
let clipboardPng:Promise<Blob>|undefined;
function canCopyImage(){return typeof ClipboardItem!=='undefined'&&typeof navigator.clipboard?.write==='function';}
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=c52Photo(choice);
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la diseño del pase.'));img.src=c52PhotoUrl(n);});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.photo_choice);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1440,mid=W/2;
 const photo=c52Photo(p.photo_choice)===1;
 ctx.fillStyle='#f8f8f6';ctx.fillRect(0,0,W,H);
 const crop=(x:number,y:number,w:number,h:number)=>{const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore();};
 if(photo){
   crop(50,50,980,660);
   const fade=ctx.createLinearGradient(0,280,0,710);fade.addColorStop(0,'#00000000');fade.addColorStop(.6,'#00000060');fade.addColorStop(1,'#141414e8');ctx.fillStyle=fade;ctx.fillRect(50,50,980,660);
 }else{
   crop(50,50,980,660);ctx.fillStyle='#ffffff45';ctx.fillRect(50,50,980,660);
   ctx.strokeStyle='#777';ctx.lineWidth=2;ctx.beginPath();ctx.arc(mid,240,115,0,Math.PI*2);ctx.stroke();ctx.font='italic 110px Georgia';ctx.fillStyle='#242424';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S & H',mid,242);
 }
 ctx.strokeStyle='#252525';ctx.lineWidth=2;ctx.strokeRect(25,25,W-50,H-50);ctx.strokeStyle='#919191';ctx.lineWidth=1;ctx.strokeRect(40,40,W-80,H-80);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=photo?'#fff':'#242424';ctx.font='24px Arial';ctx.fillText('N U E S T R A   B O D A',mid,photo?466:410);
 ctx.font='italic 92px Georgia';ctx.fillText('Salma & Hans',mid,photo?552:505);
 ctx.font='26px Arial';ctx.fillText('10 · 04 · 2027',mid,photo?640:595);
 ctx.fillStyle='#f8f8f6';ctx.fillRect(50,710,980,678);
 ctx.strokeStyle='#999';ctx.beginPath();ctx.moveTo(80,710);ctx.lineTo(1000,710);ctx.stroke();
 ctx.fillStyle='#555';ctx.font='23px Arial';ctx.fillText('R E S E R V A D O   P A R A',mid,761);
 let nameSize=55;let names:string[]=[];do{ctx.font=nameSize+'px Georgia';names=wrap(ctx,p.guest_name,850);if(names.length<=3||nameSize<=24)break;nameSize-=2;}while(nameSize>=24);
 ctx.fillStyle='#151515';const gap=Math.min(nameSize+4,124/Math.max(1,names.length));names.forEach((name,i)=>ctx.fillText(name,mid,844+(i-(names.length-1)/2)*gap));
 ctx.font='112px Georgia';ctx.fillText(String(p.capacity),mid,962);ctx.font='24px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',mid,1032);
 ctx.strokeStyle='#777';ctx.beginPath();ctx.setLineDash([7,8]);ctx.moveTo(100,1081);ctx.lineTo(980,1081);ctx.stroke();ctx.setLineDash([]);
 ctx.font='34px Georgia';ctx.fillText('Sábado 10 de abril de 2027 · 7:00 p. m.',mid,1129);ctx.font='48px Georgia';ctx.fillText('El Recoveco',mid,1184);ctx.font='26px Arial';ctx.fillText('Ceremonia y recepción · Torreón',mid,1232);
 ctx.font='23px Arial';ctx.fillStyle='#4d4d4d';ctx.fillText('CONFIRMA HASTA EL '+C52_RSVP_LABEL.toUpperCase(),mid,1300);
 ctx.font='18px Arial';ctx.fillText('CAZAMI STUDIO  ·  C-52 / '+String(p.pass_number).padStart(3,'0'),mid,1358);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.92));
 const jpg=new File([blob],'pase-C52-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
 const png=canCopyImage()?new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo copiar la imagen.')),'image/png')):undefined;
 void png?.catch(()=>{});return {jpg,png};
}
function clear(){generation++;current=undefined;file=undefined;clipboardPng=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLTextAreaElement>('shareCaption').value=input.message;byId<HTMLButtonElement>('copyPassImage').disabled=true;byId('copyPassImage').hidden=!canCopyImage();byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId('downloadAndCopy').hidden=true;byId<HTMLButtonElement>('downloadAndCopy').disabled=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const {jpg,png}=await makeImage(input);if(n!==generation)return;file=jpg;clipboardPng=png;objectUrl=URL.createObjectURL(jpg);byId<HTMLButtonElement>('copyPassImage').disabled=!png;
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;byId('downloadAndCopy').hidden=false;byId<HTMLButtonElement>('downloadAndCopy').disabled=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare({files:[jpg],text:input.message}));
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'Toca Compartir imagen + mensaje y elige WhatsApp. Revisa que aparezcan la imagen, el mensaje y los enlaces antes de enviarlos.':'Usa Descargar imagen y copiar mensaje; adjunta el JPG en WhatsApp y pega la descripción. También puedes compartir solo el enlace con su vista previa.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');
 byId('copyPassImage').addEventListener('click',async()=>{if(!file||!clipboardPng)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':clipboardPng})]);message('Imagen copiada. Pégala en el chat de WhatsApp con Ctrl + V; después copia y pega el mensaje en la descripción de la foto.');}catch{message('El navegador no permitió copiar la imagen. Descarga el JPG y adjúntalo al chat; luego pega el mensaje como descripción.');}});
 byId('copyPassMessage').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.message);message('Mensaje y enlace copiados. Pégalos en la descripción de la imagen.');}catch{const caption=byId<HTMLTextAreaElement>('shareCaption');caption.focus();caption.select();message('Mensaje seleccionado. Cópialo y pégalo en la descripción de la imagen.');}});
 byId('downloadAndCopy').addEventListener('click',async()=>{if(!current||!file)return;const caption=byId<HTMLTextAreaElement>('shareCaption');let copying:Promise<void>|undefined;try{copying=navigator.clipboard?.writeText(current.message);}catch{}byId<HTMLAnchorElement>('saveShareImage').click();try{if(!copying)throw Error();await copying;message('Imagen descargada y mensaje copiado. Abre WhatsApp, adjunta el JPG y pega el mensaje en la descripción.');}catch{caption.focus();caption.select();message('Imagen descargada. Copia el mensaje seleccionado y pégalo como descripción al adjuntar la imagen en WhatsApp.');}});
 byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],text:current.message};try{await navigator.share(data);message('Se abrió el menú para compartir la imagen. Selecciona WhatsApp y revisa que el enlace también aparezca en la descripción antes de enviar.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Copia o descarga el JPG y adjúntalo en WhatsApp, con el mensaje como descripción.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Salma & Hans · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
