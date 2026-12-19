type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2,finalized?:boolean};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
let clipboardPng:Promise<Blob>|undefined;
function pngFromFile(jpg:File):Promise<Blob>{return createImageBitmap(jpg).then(bitmap=>{const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw Error('No se pudo preparar la imagen.');}ctx.drawImage(bitmap,0,0);bitmap.close();return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo copiar la imagen.')),'image/png'));});}
function canCopyImage(){return typeof ClipboardItem!=='undefined'&&typeof navigator.clipboard?.write==='function';}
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
 const p=input.pass,img=await cover(p.capacity>=2?2:1);
 if(img.naturalHeight<img.naturalWidth*1.4)throw Error('No se pudo cargar el fondo vertical del pase.');
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1920,one=p.capacity===1,mid=one?790:455,max=one?490:680;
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
 draw(p.finalized?p.capacity+'/'+p.capacity:String(p.capacity),top+(one?430:455),one?118:220,'Georgia','#205e78');
 draw(p.finalized?(p.capacity===1?'PERSONA CONFIRMADA':'PERSONAS CONFIRMADAS'):(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS'),top+(one?510:585),27,'Arial','#205e78');
 draw('Jardín Los Arcos · 6:30 p. m.',top+(one?568:643),29);
 draw(p.finalized?'PASE DEFINITIVO':'Fecha límite de confirmación',top+(one?622:697),25,'Arial','#205e78');
 draw(p.finalized?'Asistencia confirmada':'5 de enero de 2027',top+(one?662:737),32);
 draw('CAZAMI STUDIO'+(p.pass_number?' · C-44 / '+String(p.pass_number).padStart(3,'0'):''),top+(one?715:790),20,'Arial','#205e78');
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.94));
 return new File([blob],'pase-C44-'+String(p.pass_number).padStart(3,'0')+(p.finalized?'-confirmado':'')+'.jpg',{type:'image/jpeg'});
}
export function renderPassPreview(guest:string,capacity:number){return makeImage({pass:{id:'preview',guest_name:guest,capacity,pass_number:0,photo_choice:capacity>=2?2:1},url:'',message:''});}
function clear(){generation++;current=undefined;file=undefined;clipboardPng=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId<HTMLTextAreaElement>('shareCaption').value=input.message;byId<HTMLButtonElement>('copyPassImage').disabled=true;byId('copyPassImage').hidden=!canCopyImage();byId('desktopShareHelp').hidden=false;byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const jpg=await makeImage(input);if(n!==generation)return;file=jpg;objectUrl=URL.createObjectURL(jpg);if(canCopyImage()&&typeof createImageBitmap==='function'){clipboardPng=pngFromFile(jpg);void clipboardPng.catch(()=>{});}byId<HTMLButtonElement>('copyPassImage').disabled=!clipboardPng;
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[jpg]});
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'El pase está listo. Usa Compartir imagen y enlace para elegir WhatsApp, o sigue los pasos para computadora.':'El pase está listo. En computadora, copia la imagen y pega el mensaje con su enlace como descripción de la foto.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');byId('copyPassImage').addEventListener('click',async()=>{if(!file||!clipboardPng)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':clipboardPng})]);message('Imagen copiada. Ve al chat de WhatsApp, presiona Ctrl + V y pega después el mensaje en la descripción de la foto.');}catch{message('El navegador no permitió copiar la imagen. Descarga el JPG y arrástralo al chat; luego pega el mensaje como descripción.');}});byId('copyPassMessage').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.message);message('Mensaje y enlace copiados. Pégalos en la descripción de la foto en WhatsApp y envía ambos juntos.');}catch{const caption=byId<HTMLTextAreaElement>('shareCaption');caption.focus();caption.select();message('Seleccioné el mensaje. Presiona Ctrl + C y pégalo en la descripción de la imagen.');}});byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],title:'Lizeth · Mis XV años · Pase digital',text:current.message};try{await navigator.share(data);message('Se abrió el menú para compartir. Elige WhatsApp y verifica que aparezcan la imagen y el enlace antes de enviar.');}catch(e){if((e as Error).name!=='AbortError'){message('Tu dispositivo no admite este método. Usa Copiar imagen para WhatsApp Web o descarga el JPG y pega el mensaje como descripción.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Lizeth · Mis XV años · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
