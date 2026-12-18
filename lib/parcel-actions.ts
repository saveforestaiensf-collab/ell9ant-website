import type {Database,Order} from './types.ts';
import {transitionOrder} from './domain.ts';

export type ParcelAction='validate'|'delete';
export function reserveParcelAction(order:Order,action:ParcelAction){
  if(order.test!==false || order.status!=='approved' || order.carrierStatus!=='sent' || !order.tracking || order.parcelAction)
    throw new Error('This shipment is unavailable for that action. Check its current status.');
  order.parcelAction=action==='validate'?'validating':'deleting';
  return order.tracking;
}
export async function sendParcelAction(tracking:string,action:ParcelAction,token:string,send:typeof fetch=fetch){
  const validate=action==='validate';
  const url=new URL('https://world-express.ecotrack.dz/api/v1/'+(validate?'valid/order':'delete/order'));
  url.searchParams.set('tracking',tracking);
  if(validate)url.searchParams.set('ask_collection','0');
  try{
    const res=await send(url,{method:validate?'POST':'DELETE',headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
    const data=await res.json();
    if(res.ok && data.success===true)return 'success';
    if(res.status<500 && data.success===false)return 'rejected';
  }catch{}
  return 'review';
}
export function finishParcelAction(db:Database,order:Order,action:ParcelAction,result:'success'|'rejected'|'review'){
  if(order.parcelAction!==(action==='validate'?'validating':'deleting'))throw new Error('Shipment state changed.');
  if(result==='success' && action==='delete'){
    order.carrierStatus='not_requested';
    transitionOrder(db,order.id,'cancelled');
  }
  order.parcelAction=result==='success'?(action==='validate'?'validated':'deleted'):result==='review'?'review':undefined;
  const message=result==='success'?(action==='validate'?'Shipment validated in World Express.':'Shipment deleted from World Express.'):result==='review'?'Carrier outcome unknown. Check World Express.':'World Express declined the parcel action.';
  order.timeline.push({at:new Date().toISOString(),message});
}
