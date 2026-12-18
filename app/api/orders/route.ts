import {carrierRates} from '@/lib/world-express';
import {NextRequest,NextResponse} from 'next/server';import {transact} from '@/lib/store';import {placeOrder} from '@/lib/domain';import {failure,previewGate} from '@/lib/preview';
export async function POST(req:NextRequest){const denied=previewGate(req,true);if(denied)return denied;try{const body=await req.json();const rates=await carrierRates();const order=await transact(db=>placeOrder({...db,rates},body));return NextResponse.json({id:order.id,total:order.total,shipping:order.shipping},{status:201});}catch(e){return failure(e);}}
