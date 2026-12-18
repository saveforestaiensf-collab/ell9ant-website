'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useShop,money} from './provider';
import type {Database} from '@/lib/types';
import {availableUnits} from '@/lib/inventory';

export function StockPanel({db,busy,mutate}:{db:Database;busy:boolean;mutate:(body:unknown)=>Promise<boolean>}){
 const {t,locale,notify}=useShop();
 const lots=db.inventory??[];
 const [key,setKey]=useState(()=>crypto.randomUUID());
 const [search,setSearch]=useState('');
 const fmt=(value:number)=>money(value,locale);
 return <><div className="finance-kpis">
 <div><span>{t('Units available','الوحدات المتاحة')}</span><strong>{lots.reduce((n,l)=>n+availableUnits(l,db),0)}</strong></div>
 <div><span>{t('Available stock at cost','قيمة المخزون بالتكلفة')}</span><strong>{fmt(lots.reduce((n,l)=>n+l.unitCost*availableUnits(l,db),0))}</strong></div>
 <div><span>{t('Total purchases','إجمالي المشتريات')}</span><strong>{fmt(lots.reduce((n,l)=>n+l.quantity*l.unitCost,0))}</strong></div></div>
 <div className="studio-library"><form className="panel studio-form" onSubmit={async e=>{
   e.preventDefault();const form=e.currentTarget;const d=new FormData(form);
   const lot={id:key,name:d.get('name'),size:d.get('size'),quantity:Number(d.get('quantity')),price:Number(d.get('price')),unitCost:Number(d.get('cost'))};
   if(await mutate({action:'receive-stock',lot})){form.reset();setKey(crypto.randomUUID());notify(t('Stock received','تم تسجيل المخزون'));}
 }}>
 <h2>{t('Receive stock','استلام مخزون')}</h2>
 <label>{t('Product name','اسم المنتج')}<input required minLength={2} maxLength={150} name="name"/></label>
 <label>{t('Size or variant','المقاس أو الخيار')}<input required name="size" maxLength={30} defaultValue="One size"/></label>
 <label>{t('Quantity received','الكمية المستلمة')}<input required name="quantity" type="number" min="1" max="10000" defaultValue="1"/></label>
 <label>{t('Purchase price per unit (DA)','سعر شراء الوحدة (دج)')}<input required type="number" name="cost" min="0" max="10000000" step=".01"/></label>
 <label>{t('Selling price per unit (DA)','سعر بيع الوحدة (دج)')}<input required type="number" name="price" min="1" max="10000000"/></label>
 <button className="button dark" disabled={busy}>{t('Save to stock','حفظ في المخزون')}</button></form>
 <section className="panel studio-form"><h2>{t('Stock register','سجل المخزون')}</h2><input aria-label={t('Find stock','بحث في المخزون')} placeholder={t('Find by product or variant','ابحث بالمنتج أو الخيار')} value={search} onChange={e=>setSearch(e.target.value)}/>
 {!lots.length&&<p>{t('Record your first purchase to start tracking stock costs.','سجّل أول عملية شراء لبدء تتبع تكلفة المخزون.')}</p>}
 <div className="studio-library-cards">{lots.filter(l=>(l.name+' '+l.size).toLowerCase().includes(search.toLowerCase())).map(l=>{
 const p=db.products.find(p=>p.id===l.productId);const price=p?.price??l.price;
 return <article key={l.id}><h3>{l.name}</h3><p>{l.size} · {availableUnits(l,db)} {t('available','متاح')}</p>
 <p>{t('Buy','الشراء')} {fmt(l.unitCost)} · {t('Sell','البيع')} {fmt(price)}</p>
 <p>{t('Unit margin before expenses','هامش الوحدة قبل المصاريف')} · {fmt(price-l.unitCost)}</p>
 {p?<Link className="text-link" href="/admin/products">{p.archived?t('Archived','مؤرشف'):p.published?t('Published','منشور'):t('Draft in Products','مسودة في المنتجات')}</Link>:
 <button disabled={busy} className="button outline" onClick={async()=>{if(window.confirm(t('Create a product draft for ','إنشاء مسودة منتج لـ ')+l.name+'?')&&await mutate({action:'draft-stock',id:l.id}))notify(t('Draft ready in Products','المسودة جاهزة في المنتجات'));}}>{t('Confirm to Products','تأكيد الإضافة إلى المنتجات')}</button>}</article>;
 })}</div></section></div></>;
}
