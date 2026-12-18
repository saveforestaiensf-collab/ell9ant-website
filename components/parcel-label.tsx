'use client';

import {useEffect,useMemo,useRef} from 'react';
import {createPortal} from 'react-dom';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import {Printer,X} from 'lucide-react';
import {BrandLogo} from './brand-logo';
import {money,useShop} from './provider';
import type {Order,Rate} from '@/lib/types';
import './parcel-label.css';

function Barcode({value}:{value:string}){
 const bars=useMemo(()=>{
   const output:{encodings?:{data:string}[]}={};
   try{JsBarcode(output,value,{format:'CODE128'});}catch{return '';}
   return output.encodings?.map(e=>e.data).join('')??'';
 },[value]);
 return <div className="label-code" dir="ltr">{bars&&<svg aria-hidden="true" viewBox={`0 0 ${bars.length+24} 44`} preserveAspectRatio="none" shapeRendering="crispEdges">
   <rect width="100%" height="44" fill="white"/>{Array.from(bars.matchAll(/1+/g),m=><rect key={m.index} x={12+m.index!} y="0" width={m[0].length} height="44"/>)}
 </svg>}<b>{value}</b></div>;
}

export function ParcelLabel({order,rates,close}:{order:Order;rates:Rate[];close:()=>void}){
 const {t,locale}=useShop();
 const modal=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=modal.current;dialog?.showModal();return ()=>dialog?.close();},[]);
 const c=order.customer;
 const region=rates.find(r=>Number(r.code)===Number(c.wilaya));
 const qr=useMemo(()=>QRCode.create(order.id).modules,[order.id]);
 return createPortal(<dialog className="parcel-label-dialog" ref={modal} aria-label={t('Parcel label','ملصق الطرد')} onCancel={close}>
   <div className="label-toolbar"><button className="button dark" onClick={()=>window.print()}><Printer size={16}/>{t('Print label','طباعة الملصق')}</button>
   <button className="icon-button" aria-label={t('Close','إغلاق')} onClick={close}><X/></button></div>
   <article className="shipping-sheet">
    <header><BrandLogo/><div><span>WORLD EXPRESS</span><h2>{c.deliveryType==='desk'?t('Pickup desk','استلام من المكتب'):t('Home delivery','توصيل للمنزل')}</h2></div></header>
    <section><small>{t('Tracking','رقم التتبّع')}</small><Barcode value={order.tracking!}/></section>
    <section className="label-destination"><div><small>{t('Deliver to','المرسل إليه')}</small><strong dir="auto">{c.name}</strong><bdi dir="ltr">{c.phone}</bdi></div><aside><b>{region?.code??c.wilaya}</b><span>{region?.name[locale]??c.wilaya}</span></aside>
    <p dir="auto">{[c.commune,c.deskName,c.address].filter((v,i,all)=>v&&all.indexOf(v)===i).join(' · ')}</p></section>
    <section><small>{t('Parcel contents','محتوى الطرد')}</small>{order.items.map((item,i)=><div className="label-item" key={i}><span dir="auto">{item.name} ({item.size})</span><bdi>× {item.quantity}</bdi></div>)}</section>
    <section className="label-total"><b>{t('Collect on delivery','المبلغ عند الاستلام')}</b><strong>{money(order.total,locale)}</strong></section>
    <footer><div><small>{t('Order reference','مرجع الطلب')}</small><Barcode value={order.id}/></div>
    <svg className="label-qr" aria-label={t('Order reference QR code','رمز مرجع الطلب')} viewBox={`-4 -4 ${qr.size+8} ${qr.size+8}`} shapeRendering="crispEdges"><rect x="-4" y="-4" width={qr.size+8} height={qr.size+8} fill="white"/>{Array.from(qr.data,(bit,i)=>bit?<rect key={i} x={i%qr.size} y={Math.floor(i/qr.size)} width="1" height="1"/>:null)}</svg></footer>
   </article></dialog>,document.body);
}
