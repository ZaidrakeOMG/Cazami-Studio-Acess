export const C50_PHOTOS=[{id:1,label:'Ivory en relieve'},{id:2,label:'Botánico champagne'}];
export function isC50Photo(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=C50_PHOTOS.length;}
export const c50Photo=(value:unknown)=>isC50Photo(value)?value:1;
export const c50PhotoUrl=(value:unknown)=>'/c50/portada-'+c50Photo(value)+'.webp';
