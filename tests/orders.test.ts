import test from 'node:test';
import assert from 'node:assert/strict';
import {placeOrder,transitionOrder,validateProduct,csvCell,setListingState,storefrontProducts} from '../lib/domain.ts';
import type {Database,Product} from '../lib/types.ts';
import {reserveShipment,createShipment} from '../lib/shipment.ts';
const product:Product={id:'unique-piece',name:{en:'Unique jacket',ar:'سترة'},brand:'Test',category:'Jackets & Outdoor',colour:'Green',price:3500,sizes:['L'],stock:{L:1},description:{en:'Test',ar:'اختبار'},condition:'Test',measurements:'',images:['/api/images/test.jpg'],published:true,sample:false,verified:true};
function database():Database{return {version:1,products:[structuredClone(product)],orders:[],rates:[{code:'16',name:{en:'Alger',ar:'الجزائر'},home:850,desk:450,communes:['Alger Centre'],desks:[{name:'Alger desk',commune:'Alger Centre',address:'Test office'}],verified:true}]};}
test('a sold-out override blocks checkout even after cancellation returns stock',()=>{
  const db=database();
  const order=placeOrder(db,request());
  setListingState(db,product.id,'pause');
  transitionOrder(db,order.id,'cancelled');
  assert.equal(storefrontProducts(db)[0].stock.L,0);
  assert.throws(()=>placeOrder(db,request()),/unavailable/);
  setListingState(db,product.id,'resume');
  assert.equal(storefrontProducts(db)[0].stock.L,1);
});
test('removal hides a listing and preserves its order and inventory through restoration',()=>{
  const db=database();
  const order=placeOrder(db,request());
  setListingState(db,product.id,'archive');
  assert.equal(storefrontProducts(db).length,0);
  assert.throws(()=>placeOrder(db,request()),/unavailable/);
  assert.equal(order.items[0].unitPrice,product.price);
  transitionOrder(db,order.id,'cancelled');
  setListingState(db,product.id,'restore');
  assert.equal(db.products[0].published,false);
  assert.equal(db.products[0].stock.L,1);
});
function request(){return {requestKey:crypto.randomUUID(),locale:'en',quote:{shipping:850,total:4350},customer:{name:'Test Customer',phone:'0550000000',wilaya:'16',commune:'Alger Centre',address:'Test address only',deliveryType:'home'},items:[{productId:'unique-piece',size:'L',quantity:1}]};}
test('only confirmed new orders can be submitted and each carrier request is reserved once',async()=>{
  const db=database();
  const order=placeOrder(db,request());
  assert.throws(()=>reserveShipment(order),/Confirm/);
  transitionOrder(db,order.id,'confirmed');
  assert.throws(()=>reserveShipment({...order,test:true}),/Historical/);
  assert.equal(reserveShipment(order),true);
  assert.throws(()=>reserveShipment(order),/reference/);
  assert.throws(()=>transitionOrder(db,order.id,'cancelled'),/World Express/);
  const result=await createShipment(order,'fixture',async(url,init)=>{
    assert.equal(url,'https://world-express.ecotrack.dz/api/v1/create/order');
    const body=init?.body as URLSearchParams;
    assert.equal(body.get('montant'),'4350');
    assert.equal(body.get('reference'),order.id);
    assert.equal(body.get('stop_desk'),'0');
    return Response.json({success:true,tracking:'TRACK-QA'});
  });
  assert.deepEqual(result,{state:'sent',tracking:'TRACK-QA'});
  assert.deepEqual(await createShipment(order,'fixture',async()=>{throw Error('timeout')}),{state:'review'});
  assert.deepEqual(await createShipment(order,'fixture',async()=>new Response(null,{status:422})),{state:'rejected'});
  order.tracking='TRACK-QA';order.carrierStatus='sent';
  assert.equal(reserveShipment(order),false);
});
test('saves the desk tariff and official pickup address, including on an idempotent retry',()=>{
  const db=database();
  const input=request();
  const deskOrder={...input,quote:{shipping:450,total:3950},customer:{...input.customer,deliveryType:'desk',deskName:'Alger desk'}};
  const saved=placeOrder(db,deskOrder);
  assert.equal(db.orders[0].total,3950);
  assert.equal(saved.shipping,450);
  assert.equal(saved.customer.address,'Alger desk — Test office');
  db.rates=[];
  assert.equal(placeOrder(db,deskOrder).id,saved.id);
});
test('rejects changed quotes, unknown desks and unavailable tariffs before reserving stock',()=>{
  const db=database();
  const input=request();
  assert.throws(()=>placeOrder(db,{...input,quote:{shipping:800,total:4300}}),/updated delivery fee/);
  assert.throws(()=>placeOrder(db,{...input,customer:{...input.customer,deliveryType:'desk',deskName:'Unknown'}}),/pickup desk/);
  db.rates[0].home=null;
  assert.throws(()=>placeOrder(db,input),/method is unavailable/);
  assert.equal(db.products[0].stock.L,1);
  assert.equal(db.orders.length,0);
});
test('uses server prices and tariff, ignoring client price manipulation',()=>{const db=database();const order=placeOrder(db,{...request(),total:1,shipping:0});assert.equal(order.subtotal,3500);assert.equal(order.shipping,850);assert.equal(order.total,4350);assert.equal(db.products[0].stock.L,0);});
test('a repeated submission returns the same order without reserving stock twice',()=>{const db=database();const input=request();const first=placeOrder(db,input);const second=placeOrder(db,input);assert.equal(first.id,second.id);assert.equal(db.orders.length,1);assert.equal(db.products[0].stock.L,0);assert.throws(()=>placeOrder(db,{...input,customer:{...input.customer,name:'Different Customer'}}),/different order/);});
test('another customer cannot buy the last reserved piece',()=>{const db=database();placeOrder(db,request());assert.throws(()=>placeOrder(db,request()),/no longer available/);assert.equal(db.orders.length,1);});
test('combines repeated lines before stock checks and does not partially mutate failed baskets',()=>{const db=database();const input=request();input.items.push({...input.items[0]});assert.throws(()=>placeOrder(db,input),/no longer available/);assert.equal(db.products[0].stock.L,1);assert.equal(db.orders.length,0);});
test('requires confirmation before approval and never claims a carrier submission',()=>{const db=database();const order=placeOrder(db,request());assert.throws(()=>transitionOrder(db,order.id,'approved'),/Confirm/);transitionOrder(db,order.id,'confirmed');assert.throws(()=>transitionOrder(db,order.id,'approved'),/carrier approval/);assert.equal(order.carrierStatus,'not_requested');assert.equal(order.tracking,null);});
test('cancellation releases stock exactly once',()=>{const db=database();const order=placeOrder(db,request());transitionOrder(db,order.id,'cancelled');transitionOrder(db,order.id,'cancelled');assert.equal(db.products[0].stock.L,1);assert.throws(()=>transitionOrder(db,order.id,'approved'));});
test('rejects missing price, unknown size, invalid phone and unsupported destination',()=>{for(const change of [(db:Database)=>{db.products[0].price=null;},(db:Database)=>{db.products[0].published=false;}]){const db=database();change(db);assert.throws(()=>placeOrder(db,request()));}const input=request();assert.throws(()=>placeOrder(database(),{...input,items:[{...input.items[0],size:'XL'}]}));assert.throws(()=>placeOrder(database(),{...input,customer:{...input.customer,phone:'123'}}));assert.throws(()=>placeOrder(database(),{...input,customer:{...input.customer,commune:'Not covered'}}));});
test('real product publication requires verified photos and a price',()=>{assert.throws(()=>validateProduct({...product,images:[]}));assert.throws(()=>validateProduct({...product,verified:false}));assert.throws(()=>validateProduct({...product,price:null}));assert.equal(validateProduct(product).id,product.id);});
test('spreadsheet export escapes formula prefixes, quotes and leading-zero phone strings',()=>{assert.equal(csvCell('=HYPERLINK("bad")'),'"\'=HYPERLINK(""bad"")"');assert.equal(csvCell('+213550000000'),'"\'+213550000000"');assert.equal(csvCell('Test, name'),'"Test, name"');});
import {reserveParcelAction,sendParcelAction,finishParcelAction} from '../lib/parcel-actions.ts';
test('carrier deletion restores inventory once, only after confirmed success',async()=>{
  const db=database(), o=placeOrder(db,request());
  Object.assign(o,{status:'approved',carrierStatus:'sent',tracking:'TRACK123'});
  assert.equal(reserveParcelAction(o,'delete'),'TRACK123');
  assert.throws(()=>reserveParcelAction(o,'validate'));
  const result=await sendParcelAction(o.tracking!,'delete','fixture',async(url,init)=>{
    assert.equal(new URL(String(url)).searchParams.get('tracking'),'TRACK123');
    assert.equal(init?.method,'DELETE');
    return Response.json({success:true});
  });
  finishParcelAction(db,o,'delete',result);
  assert.equal(db.products[0].stock.L,1);
  assert.equal(o.status,'cancelled');
  assert.throws(()=>finishParcelAction(db,o,'delete',result));
});
test('uncertain validation blocks additional dispatch and deletion',async()=>{
  const db=database(),o=placeOrder(db,request());
  Object.assign(o,{status:'approved',carrierStatus:'sent',tracking:'TRACK123'});
  reserveParcelAction(o,'validate');
  const result=await sendParcelAction('TRACK123','validate','fixture',async()=>{throw Error('timeout');});
  finishParcelAction(db,o,'validate',result);
  assert.equal(o.parcelAction,'review');
  assert.throws(()=>reserveParcelAction(o,'delete'));
  assert.equal(db.products[0].stock.L,0);
});
import {draftLot,receiveLot,availableUnits} from '../lib/inventory.ts';
test('received stock stays private until promoted and order costs retain their purchase basis',()=>{
 const db=database();
 const lot={id:crypto.randomUUID(),name:'Wool jacket',size:'M',quantity:2,unitCost:1400,price:3500};
 db.studio={categories:[{id:'jackets',name:'Jackets',ar:'',cover:''}],presets:[],hero:{seconds:5,images:[]},drop:{ends:null,en:'Drop',ar:'Drop'}};
 receiveLot(db,lot);receiveLot(db,lot);
 assert.equal(db.inventory!.length,1);
 draftLot(db,lot.id);draftLot(db,lot.id);
 const p=db.products[0];
 assert.equal(p.published,false);
 assert.equal(db.products.length,2);
 p.published=true;
 const order=placeOrder(db,{...request(),items:[{productId:p.id,size:'M',quantity:1}]});
 assert.equal(order.items[0].unitCost,1400);
 assert.equal(availableUnits(db.inventory![0],db),1);
 transitionOrder(db,order.id,'cancelled');
 assert.equal(availableUnits(db.inventory![0],db),2);
});
