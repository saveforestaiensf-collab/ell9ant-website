import { NextRequest, NextResponse } from 'next/server';
export function previewGate(req:NextRequest,mutating=false){
 const online=process.env.ELL9ANT_BACKEND==='firestore';
 if(!online && process.env.NODE_ENV==='production' && process.env.ELL9ANT_LOCAL_PREVIEW!=='1')return NextResponse.json({error:'Production backend is not configured. This build is a local preview.'},{status:503});
 let host:string;try{host=new URL(`http://${req.headers.get('host')??''}`).hostname;}catch{return NextResponse.json({error:'Local preview only.'},{status:403});}
 if(!(online?['ell9ant.com','www.ell9ant.com']:['localhost','127.0.0.1','[::1]']).includes(host))return NextResponse.json({error:'Local preview only.'},{status:403});
 // Next's internal request URL may use localhost even when the browser uses 127.0.0.1.
 // Compare the browser origin against the already validated Host authority instead.
 if(mutating){
  let sameOrigin=false;try{const origin=new URL(req.headers.get('origin')??'');sameOrigin=['http:','https:'].includes(origin.protocol)&&origin.host===req.headers.get('host');}catch{}
  if(!sameOrigin)return NextResponse.json({error:'Same-origin request required.'},{status:403});
 }
 return null;
}
export function failure(e:unknown){return NextResponse.json({error:e instanceof Error?e.message:'Request failed.'},{status:400});}
