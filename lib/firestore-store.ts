import {isDeepStrictEqual} from 'node:util';
import {getApps,initializeApp} from 'firebase-admin/app';
import {getFirestore,type Firestore} from 'firebase-admin/firestore';
import type {Database} from './types.ts';

const collections=['products','orders','inventory'] as const;
export function productionDatabase(){
 const app=getApps().find(a=>a.name==='ell9ant-data')??initializeApp({projectId:'ell9ant-store'},'ell9ant-data');
 return getFirestore(app,'ell9ant');
}

// Each record has its own document. Unchanged records never receive writes.
export async function firestoreStore<T>(store:Firestore,fn:(db:Database)=>Promise<T>|T,initial?:Database){
 const root=store.doc('stores/ell9ant');
 return store.runTransaction(async tx=>{
   const meta=await tx.get(root);
   if(initial && meta.exists)throw Error('Cloud store already initialized.');
   if(!initial && !meta.exists)throw Error('Cloud store has not been initialized.');
   const state=initial?structuredClone(initial):{version:meta.get('version'),studio:meta.get('studio'),products:[],orders:[],inventory:[],rates:[]} as Database;
   const previous=new Map<string,unknown>();
   for(const name of collections){
     const records=await tx.get(root.collection(name));
     if(initial&&records.size)throw Error('Cloud collection already contains records.');
     if(!initial){
       const ordered=records.docs.map(doc=>{
         const {position,record}=doc.data();
         previous.set(name+'/'+doc.id,{position,record});
         return {position,record:structuredClone(record)};
       }).sort((a,b)=>a.position-b.position);
       state[name]=ordered.map(r=>r.record);
     }
   }
   const result=await fn(state);
   for(const name of collections){
     for(const [position,record] of (state[name]??[]).entries()){
       const key=name+'/'+record.id;
       const payload=JSON.parse(JSON.stringify({position,record}));
       if(!isDeepStrictEqual(previous.get(key),payload))tx.set(root.collection(name).doc(record.id),payload);
       previous.delete(key);
     }
   }
   for(const key of previous.keys())tx.delete(root.firestore.doc(root.path+'/'+key));
   const next={version:state.version,studio:state.studio};
   if(initial||!isDeepStrictEqual(meta.data(),next))tx.set(root,next);
   return result;
 });
}
