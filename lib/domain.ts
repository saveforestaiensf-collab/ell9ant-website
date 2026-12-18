import {photoSource} from './studio-config.ts';
import { z } from 'zod';
import type { Database, Order, OrderStatus, Product } from './types.ts';

export const orderInput = z.object({
  requestKey: z.string().uuid(), locale: z.enum(['en','ar']),
  customer: z.object({name:z.string().trim().min(3).max(100), phone:z.string().trim().regex(/^(0[567]\d{8}|\+213[567]\d{8})$/),wilaya:z.string().max(5),commune:z.string().trim().min(2).max(100),address:z.string().trim().max(255),deliveryType:z.enum(['home','desk']),deskName:z.string().trim().max(200).optional()}),
  quote:z.object({shipping:z.number().nonnegative(),total:z.number().nonnegative()}).optional(),
  items:z.array(z.object({productId:z.string().max(80),size:z.string().max(30),quantity:z.number().int().min(1).max(10)})).min(1).max(30)
});
export function placeOrder(db:Database, raw:unknown):Order {
  const input=orderInput.parse(raw);
  const fingerprint=JSON.stringify({...input,requestKey:undefined,quote:undefined});
  const existing=db.orders.find(o=>o.requestKey===input.requestKey);
  if(existing){if(existing.fingerprint!==fingerprint) throw new Error('This request was already used for a different order.');return existing;}
  const rate=db.rates.find(r=>r.code===input.customer.wilaya);
  if(!rate?.verified) throw new Error('Delivery rates are unavailable for this wilaya.');
  const shipping=rate[input.customer.deliveryType];
  if(shipping==null) throw new Error('This delivery method is unavailable.');
  if(input.customer.deliveryType==='desk'){
    const office=rate.desks.find(d=>d.name===input.customer.deskName && d.commune===input.customer.commune);
    if(!office) throw new Error('Choose an available World Express pickup desk.');
    input.customer.address=[office.name,office.address].filter(Boolean).join(' — ');
  }else if(!rate.communes.includes(input.customer.commune)) throw new Error('Choose an available wilaya and commune.');
  if(input.customer.deliveryType==='home' && input.customer.address.length<5) throw new Error('Enter your full delivery address.');
  const combined=new Map<string,{productId:string;size:string;quantity:number}>();
  for(const line of input.items){const key=line.productId+'|'+line.size;const old=combined.get(key);combined.set(key,{...line,quantity:line.quantity+(old?.quantity??0)});}
  const items=[...combined.values()].map(line=>{
    const p=db.products.find(p=>p.id===line.productId);
    if(!p?.published || p.sample || p.archived || p.stockPaused || p.price===null || p.price<=0) throw new Error('A product is unavailable. Please refresh your bag.');
    if(!p.sizes.includes(line.size) || (p.stock[line.size]??0)<line.quantity) throw new Error('The selected size is no longer available.');
    const lot=db.inventory?.find(x=>x.productId===p.id);
    return {...line,name:p.name[input.locale],unitPrice:p.price,...(p.images[0]?{image:p.images[0]}:{}),...(lot?{unitCost:lot.unitCost}:{})};
  });
  const subtotal=items.reduce((sum,i)=>sum+i.unitPrice*i.quantity,0);
  if(!input.quote || input.quote.shipping!==shipping || input.quote.total!==subtotal+shipping)
    throw new Error('Review the updated delivery fee and total before confirming.');
  const now=new Date().toISOString();
  const order:Order={id:'ELL-'+crypto.randomUUID().slice(0,8).toUpperCase(),requestKey:input.requestKey,fingerprint,createdAt:now,status:'new',customer:input.customer,items,subtotal,shipping,total:subtotal+shipping,locale:input.locale,notes:'',timeline:[{at:now,message:'Order received. Stock reserved.'}],spreadsheetStatus:'not_connected',carrierStatus:'not_requested',tracking:null,test:false};
  items.forEach(line=>{db.products.find(p=>p.id===line.productId)!.stock[line.size]-=line.quantity;});
  db.orders.unshift(order);return order;
}
export function transitionOrder(db:Database,id:string,next:OrderStatus):Order{
  const o=db.orders.find(o=>o.id===id);if(!o)throw new Error('Order not found.');
  if(o.status===next)return o;
  const allowed:Record<OrderStatus,OrderStatus[]>={new:['contacting','confirmed','cancelled'],contacting:['confirmed','cancelled'],confirmed:['approved','cancelled'],approved:['cancelled'],cancelled:[]};
  if(!allowed[o.status].includes(next))throw new Error('Confirm the customer order before approving it.');
  if(['sending','review','sent'].includes(o.carrierStatus))throw new Error('Manage this shipment in World Express.');
  if(next==='approved' && !o.test)throw new Error('Use carrier approval to send this order.');
  if(next==='cancelled')o.items.forEach(i=>{const p=db.products.find(p=>p.id===i.productId);if(p)p.stock[i.size]=(p.stock[i.size]??0)+i.quantity;});
  o.status=next;o.carrierStatus=next==='approved'?'awaiting_connection':'not_requested';
  o.timeline.push({at:new Date().toISOString(),message:next==='approved'?'Approved locally. World Express connection required; nothing was sent.':next==='cancelled'?'Cancelled. Reserved stock restored.':'Status changed to '+next+'.'});return o;
}
const productInput=z.object({id:z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),name:z.object({en:z.string().trim().min(2).max(150),ar:z.string().trim().min(2).max(150)}),brand:z.string().trim().max(100),category:z.string().trim().min(1).max(80),colour:z.string().max(80).nullable(),price:z.number().int().positive().max(10000000).nullable(),sizes:z.array(z.string().trim().min(1).max(30)).min(1).max(20),stock:z.record(z.string(),z.number().int().min(0).max(10000)),description:z.object({en:z.string().max(3000),ar:z.string().max(3000)}),condition:z.string().max(100),measurements:z.string().max(300),enquiry:z.boolean().optional(),images:z.array(photoSource).max(8),published:z.boolean(),sample:z.boolean(),verified:z.boolean()});
export function validateProduct(raw:unknown):Product {
  const p=productInput.parse(raw);
  if(new Set(p.sizes).size!==p.sizes.length)throw new Error('Sizes must be unique.');
  if(p.sizes.some(s=>p.stock[s]===undefined))throw new Error('Set stock for every size.');
  if(p.published && ((!p.enquiry && p.price===null) || !p.verified || p.images.length===0))throw new Error('Add a price, original photo, and verify the product before publishing.');
  return p;
}
export function setListingState(db:Database,id:string,operation:'pause'|'resume'|'archive'|'restore'){
  const product=db.products.find(p=>p.id===id);
  if(!product)throw new Error('Product not found.');
  if(operation==='archive'){
    product.archived=true;
    product.published=false;
  }else if(operation==='restore'){
    product.archived=false;
  }else{
    if(product.archived)throw new Error('Restore the product before changing stock.');
    product.stockPaused=operation==='pause';
  }
}
export function storefrontProducts(db:Database):Product[]{
  return db.products.filter(p=>p.published&&!p.archived&&!p.sample).map(p=>p.stockPaused
    ? {...p,stock:Object.fromEntries(p.sizes.map(size=>[size,0]))}
    : p);
}
export function csvCell(value:unknown){const text=String(value??'');return '"'+(/^[=+\-@\t\r]/.test(text)?"'"+text:text).replaceAll('"','""')+'"';}
