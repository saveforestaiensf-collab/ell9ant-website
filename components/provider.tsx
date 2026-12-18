'use client';
import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from 'react';
import type {Locale,Product,Rate} from '@/lib/types';
type CartLine={productId:string;size:string;quantity:number};
type PublicStudio=Pick<import('@/lib/studio-config').StudioConfig,'categories'|'hero'|'drop'>;
type ShopContext={studio:PublicStudio|null;locale:Locale;toggleLocale:()=>void;t:(en:string,ar:string)=>string;products:Product[];rates:Rate[];loading:boolean;error:string;cart:CartLine[];add:(id:string,size:string)=>void;update:(id:string,size:string,quantity:number)=>void;clear:()=>void;refresh:()=>Promise<void>;toast:string;notify:(text:string)=>void};
const Context=createContext<ShopContext|null>(null);
export function Provider({children}:{children:ReactNode}){
 const [studio,setStudio]=useState<PublicStudio|null>(null);
 const [locale,setLocale]=useState<Locale>('en');const [products,setProducts]=useState<Product[]>([]);const [rates,setRates]=useState<Rate[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [cart,setCart]=useState<CartLine[]>([]);const [ready,setReady]=useState(false);const [toast,setToast]=useState('');
 const refresh=useCallback(async()=>{try{const res=await fetch('/api/catalog',{cache:'no-store'});const data=await res.json();if(!res.ok)throw new Error(data.error);setStudio(data.studio);setProducts(data.products);setRates(data.rates);setError('');}catch(e){setError(e instanceof Error?e.message:'Could not load catalogue.');}finally{setLoading(false);}},[]);
 useEffect(()=>{try{if(localStorage.getItem('ell-language')==='ar')setLocale('ar');const saved=JSON.parse(localStorage.getItem('ell-bag')??'[]');if(Array.isArray(saved))setCart(saved.filter(i=>typeof i.productId==='string'&&typeof i.size==='string'&&Number.isInteger(i.quantity)&&i.quantity>0&&i.quantity<=10));}catch{}setReady(true);void refresh();},[refresh]);
 useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dir=locale==='ar'?'rtl':'ltr';if(ready)localStorage.setItem('ell-language',locale);},[locale,ready]);
 useEffect(()=>{if(ready)localStorage.setItem('ell-bag',JSON.stringify(cart));},[cart,ready]);
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3500);return()=>clearTimeout(timer);},[toast]);
 const t=(en:string,ar:string)=>locale==='ar'?ar:en;
 const update=(id:string,size:string,quantity:number)=>setCart(lines=>quantity<=0?lines.filter(i=>i.productId!==id||i.size!==size):lines.map(i=>i.productId===id&&i.size===size?{...i,quantity:Math.min(quantity,10)}:i));
 const add=(id:string,size:string)=>{setCart(lines=>{const current=lines.find(i=>i.productId===id&&i.size===size);const p=products.find(p=>p.id===id);const max=Math.min(p?.stock[size]??0,10);if(max===0)return lines;if(current)return lines.map(i=>i===current?{...i,quantity:Math.min(i.quantity+1,max)}:i);return [...lines,{productId:id,size,quantity:1}];});setToast(t('Added to your bag','تمت الإضافة إلى حقيبتك'));};
 return <Context.Provider value={{studio,locale,t,toggleLocale:()=>setLocale(l=>l==='en'?'ar':'en'),products,rates,loading,error,cart,add,update,clear:()=>setCart([]),refresh,toast,notify:setToast}}>{children}{toast&&<div className="toast" role="status">{toast}</div>}</Context.Provider>;
}
export function useShop(){const context=useContext(Context);if(!context)throw new Error('Shop context missing');return context;}
export const money=(n:number,locale:Locale='en')=>new Intl.NumberFormat(locale==='ar'?'ar-DZ':'en-DZ',{maximumFractionDigits:2}).format(n)+(locale==='ar'?' دج':' DA');
