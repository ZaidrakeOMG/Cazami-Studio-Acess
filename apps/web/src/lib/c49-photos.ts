export const C49_PHOTOS=[{id:1,label:'Retrato en el bosque'},{id:2,label:'Retrato cercano'}];
export function isC49Photo(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=C49_PHOTOS.length;}
export const c49Photo=(value:unknown)=>isC49Photo(value)?value:1;
export const c49PhotoUrl=(value:unknown)=>'/c49/portada-'+c49Photo(value)+'.webp';
