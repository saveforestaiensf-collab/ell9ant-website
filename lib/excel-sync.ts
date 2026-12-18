import { promises as fs } from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {availableUnits} from './inventory.ts';
import type {Database} from './types';
import {csvCell} from './domain.ts';
import type { Order } from './types';

export const workbookName = 'ELL9ANT Studio.xlsx';
export function financeFolder() {
  return process.env.ELL9ANT_EXCEL_FOLDER;
}

export function orderFeed(orders: Order[]) {
  const headers = ['Order ID','Order month','Created','Status','Customer','Phone','Wilaya','Commune','Delivery method','Address or desk','Pieces','Merchandise DZD','Shipping charged DZD','COD total DZD','Tracking','Notes','Order goods cost DZD'];
  const rows = orders.filter(o => !o.test).map(o => {
    const date = new Date(o.createdAt).toLocaleDateString('sv-SE',{timeZone:'Africa/Algiers'});
    return [o.id,date.slice(0,7),date,o.status,o.customer.name,o.customer.phone,o.customer.wilaya,o.customer.commune,o.customer.deliveryType,o.customer.address || o.customer.deskName,o.items.map(i=>`${i.name} (${i.size}) × ${i.quantity}`).join('; '),o.subtotal,o.shipping,o.total,o.tracking,o.notes,o.items.every(i=>i.unitCost!==undefined)?o.items.reduce((n,i)=>n+i.quantity*i.unitCost!,0):''];
  });
  return '\uFEFF' + [headers,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
}

// Called inside the store's serialized commit queue. Retry failed writes on the next read or change.
export async function mirrorOrders(orders: Order[],db:Pick<Database,"inventory"|"products">) {
  const dir = financeFolder();
  if (!dir) return 'off';
  const target = path.join(dir,'Orders feed.csv');
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await fs.mkdir(dir,{recursive:true});
    const body = orderFeed(orders);
    if (await fs.readFile(target,'utf8').catch(()=>null) !== body) {
      await fs.writeFile(temporary,body);
      await fs.rename(temporary,target);
    }
    const inventory=[['Lot','Received','Product','Option','Units received','Available','Unit cost DZD','Selling price DZD','Purchase total DZD','Available cost DZD','Listing'],...(db.inventory??[]).map(lot=>{
      const product=db.products.find(p=>p.id===lot.productId);
      const units=availableUnits(lot,db);
      return [lot.id,lot.received,lot.name,lot.size,lot.quantity,units,lot.unitCost,product?.price??lot.price,lot.quantity*lot.unitCost,units*lot.unitCost,product?(product.archived?'Archived':product.published?'Published':'Draft'):'Stock only'];
    })].map(row=>row.map(csvCell).join(',')).join('\r\n');
    const inventoryFile=path.join(dir,'Stock feed.csv');
    const stockBody='\uFEFF'+inventory;
    if(await fs.readFile(inventoryFile,'utf8').catch(()=>null)!==stockBody){
      await fs.writeFile(temporary,stockBody);await fs.rename(temporary,inventoryFile);
    }
    await fs.access(path.join(dir,workbookName));
    return 'ready';
  } catch {
    await fs.rm(temporary,{force:true}).catch(()=>{});
    return 'pending';
  }
}
