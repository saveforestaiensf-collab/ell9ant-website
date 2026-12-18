import {NextRequest,NextResponse} from 'next/server';
import {snapshot} from '@/lib/store';import {previewGate} from '@/lib/preview';
import {storefrontProducts} from '@/lib/domain';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){const denied=previewGate(req);if(denied)return denied;const db=await snapshot();return NextResponse.json({products:storefrontProducts(db),rates:db.rates,studio:db.studio?{categories:db.studio.categories,hero:db.studio.hero,drop:db.studio.drop}:null,mode:'local-preview'});}
