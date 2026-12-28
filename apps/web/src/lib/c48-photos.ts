export const C48_PHOTOS = Array.from({length:18},(_,i)=>({id:i+1,label:i===0?'Estilo vaquero':i===1?'Retrato elegante':'Foto '+String(i+1).padStart(2,'0')}));
export function isC48Photo(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=C48_PHOTOS.length;}
export const c48Photo=(value:unknown)=>isC48Photo(value)?value:1;
export const c48PhotoUrl=(value:unknown)=>'/c48/portada-'+c48Photo(value)+'.webp';
