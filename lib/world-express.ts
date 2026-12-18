import 'server-only';
import {reserveParcelAction,sendParcelAction,finishParcelAction,type ParcelAction} from './parcel-actions';
import {randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import {get} from 'node:https';
import type {IncomingMessage} from 'node:http';
import path from 'node:path';
import {buildCarrierRates} from './carrier-rates.ts';
import {createShipment,reserveShipment} from './shipment.ts';
import type {Rate} from './types.ts';

const tokenFile = path.join(process.cwd(), '.data', 'private', 'world-express.token');

export async function approveAndSend(id:string){
  const {transact}=await import('./store');
  const token=await fs.readFile(tokenFile,'utf8').then(v=>v.trim(),()=>'');
  if(!token) throw new Error('Connect World Express before approving.');
  const order=await transact(db=>{
    const order=db.orders.find(o=>o.id===id);
    if(!order) throw new Error('Order not found.');
    return reserveShipment(order)?order:null;
  });
  if(!order)return;
  const result=await createShipment(order,token);
  await transact(db=>{
    const current=db.orders.find(o=>o.id===id)!;
    current.carrierStatus=result.state;
    if(result.state==='sent'){current.status='approved';current.tracking=result.tracking;}
    current.timeline.push({at:new Date().toISOString(),message:result.state==='sent'?'Shipment created: '+result.tracking:
      result.state==='rejected'?'World Express rejected the request.':'Delivery response uncertain. Check the order reference in World Express.'});
  });
  if(result.state!=='sent') throw new Error(result.state==='review'?'Check this reference in World Express. Automatic resubmission is blocked.':'World Express rejected the shipment. Check account access and delivery details.');
}

export async function manageParcel(id:string,action:ParcelAction){
  const {transact}=await import('./store');
  const token=(await fs.readFile(tokenFile,'utf8').catch(()=> '')).trim();
  if(!token)throw new Error('Connect World Express first.');
  const tracking=await transact(db=>{
    const order=db.orders.find(o=>o.id===id);
    if(!order)throw new Error('Order not found.');
    return reserveParcelAction(order,action);
  });
  const result=await sendParcelAction(tracking,action,token);
  await transact(db=>finishParcelAction(db,db.orders.find(o=>o.id===id)!,action,result));
  if(result!=='success')throw new Error(result==='review'?'Outcome uncertain. Check this tracking number in World Express.':'World Express declined this action. Check the shipment status.');
}

let cachedRates: {token:string; expires:number; pending:Promise<Rate[]>} | undefined;

export async function carrierRates():Promise<Rate[]> {
  const token = await fs.readFile(tokenFile,'utf8').then(text=>text.trim(),()=>'');
  if(!token) return [];
  if(cachedRates?.token===token && cachedRates.expires>Date.now()) return cachedRates.pending;
  async function read(resource:string) {
    const response=await fetch('https://world-express.ecotrack.dz/api/v1/get/'+resource,{
      headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',
      cache:'no-store',signal:AbortSignal.timeout(10000)
    });
    if(!response.ok) throw new Error('Carrier rates unavailable');
    return response.json();
  }
  const pending=Promise.all([read('wilayas'),read('fees'),read('communes'),read('desks')])
    .then(([wilayas, fees, communes, desks])=>buildCarrierRates(wilayas,fees,communes,desks))
    .catch(()=>{
      if(cachedRates?.pending===pending) cachedRates.expires=Date.now()+10000;
      return [];
    });
  cachedRates={token,expires:Date.now()+300000,pending};
  return pending;
}

export async function verifyCarrierToken(token: string) {
  try {
    const url = new URL('https://world-express.ecotrack.dz/api/v1/validate/token');
    url.searchParams.set('api_token', token);
    // This endpoint takes a secret in its query. Keep its URL outside Next's fetch logs.
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      get(url, {headers: {Accept: 'application/json'}, signal: AbortSignal.timeout(10000)}, resolve)
        .once('error', reject);
    });
    if (response.statusCode !== 200) {
      response.resume();
      return response.statusCode === 401 ? 'rejected' : 'unavailable';
    }
    response.setEncoding('utf8');
    let json = '';
    for await (const chunk of response) {
      json += chunk;
      if (json.length > 16384) return 'unavailable';
    }
    const body = JSON.parse(json);
    if (body?.success === true) return 'connected';
    return body?.success === false ? 'rejected' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export async function connectionStatus() {
  let token: string;
  try {
    token = (await fs.readFile(tokenFile, 'utf8')).trim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 'missing';
    return 'unavailable';
  }
  return verifyCarrierToken(token);
}

export async function connectCarrier(token: string) {
  const state = await verifyCarrierToken(token);
  if (state !== 'connected') return state;
  await fs.mkdir(path.dirname(tokenFile), {recursive: true, mode: 0o700});
  const temporary = tokenFile + '.' + randomUUID();
  try {
    await fs.writeFile(temporary, token, {mode: 0o600, flag: 'wx'});
    await fs.rename(temporary, tokenFile);
  } finally {
    await fs.rm(temporary, {force: true});
  }
  return state;
}
