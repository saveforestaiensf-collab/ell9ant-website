import { promises as fs } from 'node:fs';
import path from 'node:path';
import draft from '@/catalog/products.draft.json';
import recent from '@/catalog/instagram-recent.json';
import instagram from '@/catalog/instagram.json';
import {validateProduct} from './domain';
import {initialStudio} from './studio-config';
import {mirrorOrders} from './excel-sync';
import {carrierRates} from './world-express';
import type { Database, Product } from './types';

const directory=path.join(process.cwd(),'.data');const file=path.join(directory,'preview.json');
function seed():Database {
 const products:Product[]=draft.products.map(p=>({id:p.draftId,name:p.name,brand:p.brand,category:p.category,colour:p.colour,price:null,sizes:[p.labelSize??'One size'],stock:{[p.labelSize??'One size']:0},description:{en:'',ar:''},condition:'To verify',measurements:'',images:[],published:false,sample:false,verified:false}));
 const samples:Product[]=[
 {id:'sample-rock',name:{en:'Rock graphic tee',ar:'تيشرت روك بطباعة'},brand:'THE GRAPHIC EDIT',category:'T-shirts',colour:'Black',price:2500,sizes:['S','M','L','XL'],stock:{S:2,M:2,L:2,XL:2},description:{en:'A graphic tee for an easy, everyday silhouette. This is a sample listing for testing the shop; the illustration is not a product photograph.',ar:'تيشرت بطباعة لإطلالة يومية مريحة. هذا منتج تجريبي لاختبار المتجر؛ الرسم ليس صورة للمنتج.'},condition:'Sample listing',measurements:'',images:[],published:true,sample:true,verified:false},
 {id:'sample-outdoor',name:{en:'Alpine shell jacket',ar:'سترة ألباين خارجية'},brand:'THE OUTDOOR EDIT',category:'Jackets & Outdoor',colour:'Olive',price:6500,sizes:['M','L'],stock:{M:1,L:1},description:{en:'A layered outdoor silhouette, imagined for the ELL9ANT preview. Sample price and stock only.',ar:'تصميم سترة خارجية لعرض متجر ELL9ANT التجريبي. السعر والمخزون للاختبار فقط.'},condition:'Sample listing',measurements:'',images:[],published:true,sample:true,verified:false},
 {id:'sample-rugby',name:{en:'Club stripe polo',ar:'بولو كلوب مخطط'},brand:'THE VINTAGE EDIT',category:'Polos',colour:'Burgundy',price:3800,sizes:['L'],stock:{L:2},description:{en:'A classic rugby-inspired shape. Illustration and sample data for the local preview only.',ar:'قصة كلاسيكية مستوحاة من قمصان الرغبي. الرسم والبيانات للعرض المحلي التجريبي فقط.'},condition:'Sample listing',measurements:'',images:[],published:true,sample:true,verified:false},
 {id:'sample-hoodie',name:{en:'Everyday heavyweight hoodie',ar:'هودي يومي ثقيل'},brand:'THE ESSENTIALS EDIT',category:'Hoodies',colour:'Cream',price:4200,sizes:['M','L','XL'],stock:{M:2,L:1,XL:1},description:{en:'A relaxed wardrobe staple. A sample product to try the shopping and order workflow.',ar:'قطعة مريحة للاستخدام اليومي. منتج تجريبي لاختبار التسوق وإدارة الطلبات.'},condition:'Sample listing',measurements:'',images:[],published:true,sample:true,verified:false}
 ];return {version:1,products:[...samples,...products],orders:[],rates:[]};
}
async function read():Promise<Database>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;const data=seed();await fs.mkdir(directory,{recursive:true});await fs.writeFile(file,JSON.stringify(data,null,2));return data;}}
// Single-process local preview only. Production requires a transactional database.
const globalStore=globalThis as typeof globalThis & {ellQueue?:Promise<unknown>; excelFeed?:string};
export async function transact<T>(fn:(db:Database)=>T|Promise<T>):Promise<T>{
 if(process.env.ELL9ANT_BACKEND==='firestore'){
   const {firestoreStore,productionDatabase}=await import('./firestore-store');
   return firestoreStore(productionDatabase(),fn);
 }
 const run=(globalStore.ellQueue??Promise.resolve()).then(async()=>{
   const db=await read();
   if(db.version===1){
     const existing=new Set(db.products.map(product=>product.id));
     const additions=instagram.filter(row=>!existing.has(row.id)).map(row=>({
       ...validateProduct(row),sourcePost:row.sourcePost,stockPaused:row.stockPaused??false
     }));
     db.products.unshift(...additions);
     db.version=2;
   }
   if(db.version===2){
     for(const row of instagram){
       const product=db.products.find(p=>p.id===row.id);
       if(product && product.images.length===1 && product.images[0]===row.images[0]){
         product.images=[...row.images];
       }
     }
     db.version=3;
   }
   if(db.version===3){
     // Earlier versions appended staff-created listings after the imported batches.
     const seededIds=new Set([...seed().products,...instagram].map(product=>product.id));
     const staffProducts=db.products.filter(product=>!seededIds.has(product.id));
     db.products=[...staffProducts.reverse(),...db.products.filter(product=>seededIds.has(product.id))];
     db.version=4;
   }
   if(db.version===4){
     const ordered=recent.map(row=>{
       const existing=db.products.find(p=>p.id===row.id || p.sourcePost===row.sourcePost);
       if(existing){
         if(!existing.archived && existing.id==='ig-DgVws__jolt' && !existing.verified && existing.price===null)
           Object.assign(existing,validateProduct(row));
         return existing;
       }
       return {...validateProduct(row),sourcePost:row.sourcePost};
     });
     const imported=new Set(ordered.map(p=>p.id));
     db.products=[...ordered,...db.products.filter(p=>!imported.has(p.id))];
     db.version=5;
   }
   db.studio??=initialStudio(db.products);
   const result=await fn(db);await fs.mkdir(directory,{recursive:true});const temp=file+'.tmp';await fs.writeFile(temp,JSON.stringify(db,null,2));await fs.rename(temp,file);globalStore.excelFeed=await mirrorOrders(db.orders,db);return result;
 });
 globalStore.ellQueue=run.catch(()=>{});return run;
}
export async function snapshot(){
 const [db,rates]=await Promise.all([transact(db=>structuredClone(db)),carrierRates()]);
 return {...db,rates,excelFeed:globalStore.excelFeed};
}
