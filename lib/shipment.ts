import type {Order} from './types.ts';

export function reserveShipment(order:Order) {
  if(order.test !== false) throw new Error('Historical order. Carrier submission is disabled.');
  if(order.carrierStatus==='sent' && order.tracking) return false;
  if(order.carrierStatus==='sending'||order.carrierStatus==='review')
    throw new Error('Check this order reference in World Express before taking further action.');
  if(order.status!=='confirmed') throw new Error('Confirm the customer before sending the order.');
  if(order.customer.address.length>255) throw new Error('The delivery address exceeds the carrier limit.');
  order.carrierStatus='sending';
  order.timeline.push({at:new Date().toISOString(),message:'Shipment requested from World Express.'});
  return true;
}

export async function createShipment(order:Order,token:string,send:typeof fetch=fetch) {
  const c=order.customer;
  const fields=new URLSearchParams({reference:order.id,nom_client:c.name,telephone:c.phone.replace(/^\+213/,'0'),
    adresse:c.address,commune:c.commune,code_wilaya:String(Number(c.wilaya)),montant:String(order.total),
    type:'1',stop_desk:c.deliveryType==='desk'?'1':'0',stock:'0',
    produit:order.items.map(i=>i.name+' ('+i.size+') × '+i.quantity).join(', ').slice(0,255)});
  try {
    const response=await send('https://world-express.ecotrack.dz/api/v1/create/order',{
      method:'POST',headers:{Authorization:'Bearer '+token,Accept:'application/json'},body:fields,
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
    if([401,403,422].includes(response.status)) return {state:'rejected'} as const;
    const result=await response.json();
    if(response.ok && result.success===true && typeof result.tracking==='string' && result.tracking.trim())
      return {state:'sent',tracking:result.tracking.trim()} as const;
    if(response.ok && result.success===false && result.error===10002) return {state:'rejected'} as const;
  } catch { /* The carrier may have accepted the request before the connection failed. */ }
  return {state:'review'} as const;
}
