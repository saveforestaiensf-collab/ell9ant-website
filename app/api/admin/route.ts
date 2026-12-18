import {draftLot,receiveLot} from '@/lib/inventory';
import {studioSchema} from '@/lib/studio-config';
import {readExcelDashboard} from '@/lib/excel-dashboard';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {financeFolder,workbookName} from '@/lib/excel-sync';
import {manageParcel,approveAndSend,connectCarrier,connectionStatus} from '@/lib/world-express';
import {isDeepStrictEqual} from 'node:util';
import {staffGate} from '@/lib/staff-server';
import {NextRequest,NextResponse} from 'next/server';import {snapshot,transact} from '@/lib/store';import {transitionOrder,validateProduct,csvCell,setListingState} from '@/lib/domain';import {failure,previewGate} from '@/lib/preview';import {z} from 'zod';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){const denied=previewGate(req);if(denied)return denied;const unauthorized=await staffGate(req);if(unauthorized)return unauthorized;
 if(req.nextUrl.searchParams.get('connection')==='world-express')return NextResponse.json({state:await connectionStatus()},{headers:{'Cache-Control':'private, no-store'}});
 if(req.nextUrl.searchParams.get('view')==='excel'){
   const folder=financeFolder();
   if(!folder)return NextResponse.json({error:'Workbook not configured'},{status:503});
   try {
     return NextResponse.json(await readExcelDashboard(path.join(folder,workbookName)),{headers:{'Cache-Control':'private, no-store'}});
   } catch {return NextResponse.json({error:'Workbook unavailable'},{status:503});}
 }
 if(req.nextUrl.searchParams.get('export')==='dashboard'){
   const folder=financeFolder();
   if(!folder)return NextResponse.json({error:'Dashboard unavailable'},{status:404});
   try {
     const file=await readFile(path.join(folder,workbookName));
     return new NextResponse(new Uint8Array(file),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="ELL9ANT Studio.xlsx"','Cache-Control':'private, no-store'}});
   } catch {return NextResponse.json({error:'Workbook unavailable'},{status:503});}
 }
 const db=await snapshot();
 if(req.nextUrl.searchParams.get('export')==='orders'){
 const header=['Order ID','Date','Customer','Phone','Products','Wilaya','Commune','Delivery','Address','Subtotal DZD','Shipping DZD','Total DZD','Status','Tracking','Historical record'];
 const rows=db.orders.map(o=>[o.id,o.createdAt,o.customer.name,o.customer.phone,o.items.map(i=>`${i.name} (${i.size}) x${i.quantity}`).join('; '),o.customer.wilaya,o.customer.commune,o.customer.deliveryType,o.customer.address,o.subtotal,o.shipping,o.total,o.status,o.tracking,o.test?'YES':'NO']);
 return new NextResponse('\uFEFF'+[header,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="ell9ant-orders.csv"'}});
 }return NextResponse.json(db);
}
export async function POST(req:NextRequest){const denied=previewGate(req,true);if(denied)return denied;const unauthorized=await staffGate(req);if(unauthorized)return unauthorized;try{const body=await req.json();
 if(body.action==='connect-world-express'){
   const token=z.string().trim().min(1).max(4096).regex(/^[!-~]+$/).safeParse(body.token);
   if(!token.success)return NextResponse.json({state:'rejected'},{status:400});
   try { const state=await connectCarrier(token.data);return NextResponse.json({state},{status:state==='connected'?200:state==='rejected'?422:503}); }
   catch {return NextResponse.json({state:'unavailable'},{status:503});}
 }
 if(body.action==='receive-stock')await transact(db=>receiveLot(db,body.lot));
 else if(body.action==='draft-stock')await transact(db=>draftLot(db,z.string().uuid().parse(body.id)));
 else if(body.action==='studio'){
   const next=studioSchema.parse(body.config);
   await transact(db=>{
     if(!db.studio || !isDeepStrictEqual(body.previous,db.studio))throw new Error('Settings changed. Reload before saving.');
     const renamed=new Map<string,string>();
     for(const old of db.studio.categories){
       const replacement=next.categories.find(c=>c.id===old.id);
       if(!replacement && db.products.some(p=>p.category===old.name))throw new Error('Move products to another category before removing this one.');
       if(replacement)renamed.set(old.name,replacement.name);
     }
     for(const product of db.products)product.category=renamed.get(product.category)??product.category;
     db.studio=next;
   });
 } else if(body.action==='product'){const product=validateProduct(body.product);await transact(db=>{
   const current=db.products.find(p=>p.id===product.id);
   if(current?.archived || ('previous' in body && !isDeepStrictEqual(current??null,body.previous)))throw new Error('This listing changed. Reopen it before saving.');
   if(!db.studio?.categories.some(c=>c.name===product.category))throw new Error("Choose a current category.");
   if(current)Object.assign(current,product);
   else db.products.unshift(product);
 });}
 else if(body.action==='listing'){
   const input=z.object({id:z.string().max(80),operation:z.enum(['pause','resume','archive','restore'])}).parse(body);
   await transact(db=>setListingState(db,input.id,input.operation));
 }
 else if(body.action==='parcel'){
   const {id,operation}=z.object({id:z.string().max(80),operation:z.enum(['validate','delete'])}).parse(body);
   await manageParcel(id,operation);
 }
 else if(body.action==='status'){const input=z.object({id:z.string(),status:z.enum(['new','contacting','confirmed','approved','cancelled'])}).parse(body);if(input.status==='approved')await approveAndSend(input.id);else await transact(db=>transitionOrder(db,input.id,input.status));}
 else if(body.action==='notes'){const input=z.object({id:z.string(),notes:z.string().max(3000)}).parse(body);await transact(db=>{const order=db.orders.find(o=>o.id===input.id);if(!order)throw new Error('Order not found.');order.notes=input.notes;});}
 else throw new Error('Unknown action.');return NextResponse.json({ok:true});}catch(e){return failure(e);}}
