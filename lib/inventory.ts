import {z} from 'zod';
import type {Database,StockLot} from './types.ts';

export const lotInput=z.object({id:z.string().uuid(),name:z.string().trim().min(2).max(150),size:z.string().trim().min(1).max(30),
 quantity:z.number().int().min(1).max(10000),unitCost:z.number().nonnegative().max(10000000),price:z.number().int().positive().max(10000000)});
export function receiveLot(db:Database,input:unknown){
 const lot=lotInput.parse(input);
 const lots=db.inventory??=[];
 if(!lots.some(x=>x.id===lot.id))lots.unshift({...lot,received:new Date().toISOString()});
}
export function draftLot(db:Database,id:string){
 const lot=db.inventory?.find(x=>x.id===id);
 if(!lot)throw Error('Stock entry not found.');
 if(lot.productId)return;
 const category=db.studio?.categories[0]?.name;
 if(!category)throw Error('Add a product category first.');
 const productId='stock-'+lot.id;
 db.products.unshift({id:productId,name:{en:lot.name,ar:lot.name},brand:'',category,colour:null,price:lot.price,sizes:[lot.size],stock:{[lot.size]:lot.quantity},description:{en:'',ar:''},condition:'',measurements:'',images:[],published:false,sample:false,verified:false});
 lot.productId=productId;
}
export function availableUnits(lot:StockLot,db:Pick<Database,'products'>){
 if(!lot.productId)return lot.quantity;
 return Object.values(db.products.find(p=>p.id===lot.productId)?.stock??{}).reduce((a,b)=>a+b,0);
}
