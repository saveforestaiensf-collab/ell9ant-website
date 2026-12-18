import test from 'node:test';
import assert from 'node:assert/strict';
import type {Firestore} from 'firebase-admin/firestore';
import {firestoreStore} from '../lib/firestore-store.ts';
import {setListingState} from '../lib/domain.ts';

test('in-place product edits and archive survive fresh transactions',async()=>{
 const records=new Map([['p',{position:0,record:{id:'p',name:{en:'Original'},images:['front','back'],sample:true,published:false}}]]);
 const meta={version:5,studio:{}};
 const root={collection:(name:string)=>({name,doc:(id:string)=>id})};
 const tx={
  get:async(ref:{name?:string})=>ref===root?{exists:true,get:(key:keyof typeof meta)=>meta[key],data:()=>meta}:
   {docs:ref.name==='products'?[...records].map(([id,value])=>({id,data:()=>structuredClone(value)})):[]},
  set:(id:string,value:typeof records extends Map<string,infer V>?V:never)=>records.set(id,structuredClone(value))
 };
 const store={doc:()=>root,runTransaction:(run:(value:typeof tx)=>unknown)=>run(tx)} as unknown as Firestore;
 await firestoreStore(store,db=>{const p=db.products[0];p.name.en='Updated';p.images.pop();p.sample=false;p.published=true;});
 const saved=await firestoreStore(store,db=>db.products[0]);
 assert.equal(saved.name.en,'Updated');
 assert.deepEqual(saved.images,['front']);
 assert.equal(saved.sample,false);
 assert.equal(saved.published,true);
 await firestoreStore(store,db=>setListingState(db,'p','archive'));
 assert.equal((await firestoreStore(store,db=>db.products[0])).archived,true);
});
