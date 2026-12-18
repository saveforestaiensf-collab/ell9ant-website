'use client';
import {useState} from 'react';
import {X} from 'lucide-react';
import type {StudioConfig} from '@/lib/studio-config';
import type {Product} from '@/lib/types';
import {staffFetch} from '@/lib/staff-client';
import {useShop} from './provider';

export function PhotoPicker({add,disabled=false,urlOnly=false}:{add:(url:string)=>void;disabled?:boolean;urlOnly?:boolean}){
 const {t,notify}=useShop();
 const [url,setUrl]=useState(''),[loading,setLoading]=useState(false);
 async function upload(file?:File){
   if(!file)return;
   setLoading(true);
   try{
     
     const response=await staffFetch('/api/upload',{method:'POST',body:file});
     const data=await response.json();if(!response.ok)throw Error(data.error);add(data.url);
   }catch(e){notify(e instanceof Error?e.message:t('Upload failed','تعذر الرفع'));}
   finally{setLoading(false);}
 }
 return <fieldset className="studio-photo" disabled={disabled||loading}><legend>{t('Add photo','إضافة صورة')}</legend>
 {!urlOnly&&<input aria-label={t('Upload photo','رفع صورة')} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/>}
 <div><input aria-label={t('Direct image URL','رابط الصورة المباشر')} placeholder="https://…" value={url} onChange={e=>setUrl(e.target.value)}/>
 <button type="button" className="button outline" disabled={!url.trim()} onClick={()=>{try{const parsed=new URL(url);if(parsed.protocol!=='https:')throw Error();add(parsed.href);setUrl('');}catch{notify(t('Enter an HTTPS image URL','أدخل رابط صورة يبدأ بـ HTTPS'));}}}>{t('Add URL','إضافة الرابط')}</button></div></fieldset>;
}

type Props={config:StudioConfig;products:Product[];busy:boolean;save:(next:StudioConfig)=>Promise<boolean>};
export function LibraryPanel({config,products,busy,save,kind}:Props&{kind:'categories'|'presets'}){
 const {t,locale}=useShop();const cats=kind==='categories';
 const [id,setId]=useState(''),[name,setName]=useState(''),[ar,setAr]=useState(''),[cover,setCover]=useState(''),[values,setValues]=useState('');
 const entries=config[kind];
 function reset(){setId('');setName('');setAr('');setCover('');setValues('');}
 async function submit(){
   const key=id||crypto.randomUUID();
   const common={id:key,name:name.trim()};
   const next={...config};
   if(cats){
     const entry={...common,ar:ar.trim(),cover};
     next.categories=id?config.categories.map(c=>c.id===id?entry:c):[...config.categories,entry];
   }else{
     const entry={...common,values:[...new Set(values.split(/[,،]/).map(s=>s.trim()).filter(Boolean))]};
     next.presets=id?config.presets.map(c=>c.id===id?entry:c):[...config.presets,entry];
   }
   if(await save(next))reset();
 }
 return <div className="studio-library"><form className="panel studio-form" onSubmit={e=>{e.preventDefault();void submit();}}>
 <h2>{id?t('Edit','تعديل'):t('Add new','إضافة')} {cats?t('category','فئة'):t('preset','قالب')}</h2>
 <label>{t('Name','الاسم')}<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
 {cats?<><label>{t('Arabic name','الاسم بالعربية')}<input dir="rtl" maxLength={80} value={ar} onChange={e=>setAr(e.target.value)}/></label>
 {cover&&<div className="studio-image"><img src={cover} alt=""/><button type="button" aria-label={t('Remove cover','حذف الغلاف')} onClick={()=>setCover('')}><X/></button></div>}<PhotoPicker add={setCover}/></>:
 <label>{t('Size or colour options, separated by commas','خيارات المقاس أو اللون، مفصولة بفواصل')}<input required value={values} onChange={e=>setValues(e.target.value)} placeholder="S, M, L, XL"/></label>}
 <button disabled={busy} className="button dark">{t('Save','حفظ')}</button>{id&&<button type="button" className="text-link" onClick={reset}>{t('Cancel','إلغاء')}</button>}</form>
 <section className="panel studio-form"><h2>{cats?t('Categories','الفئات'):t('Variant presets','قوالب الخيارات')} <small>({entries.length})</small></h2><div className="studio-library-cards">
 {entries.map(item=>{
 const count=cats?products.filter(p=>p.category===item.name).length:0;
 return <article key={item.id}>{'cover' in item&&item.cover&&<img className="studio-cover-thumb" src={item.cover} alt=""/>}<h3>{locale==='ar'&&'ar' in item&&item.ar?item.ar:item.name}</h3><p>{'values' in item?item.values.join(' · '):count+' '+t('products','منتجات')}</p>
 <div><button className="text-link" onClick={()=>{setId(item.id);setName(item.name);if('cover' in item){setAr(item.ar);setCover(item.cover);}else setValues(item.values.join(', '));}}>{t('Edit','تعديل')}</button>
 <button className="text-link" disabled={busy||count>0} title={count?t('Move assigned products first','انقل المنتجات أولاً'):undefined} onClick={async()=>{if(window.confirm(t('Remove','حذف')+' '+item.name+'?')&&await save({...config,[kind]:entries.filter(c=>c.id!==item.id)})&&item.id===id)reset();}}>{t('Remove','حذف')}</button></div></article>;
 })}</div></section></div>;
}

export function DisplaySettings({config,busy,save}:Props){
 const {t}=useShop();
 const [hero,setHero]=useState(config.hero),[drop,setDrop]=useState(config.drop);
 const [minutes,setMinutes]=useState(0),[hours,setHours]=useState(1);
 return <div className="studio-library"><form className="panel studio-form" onSubmit={e=>{e.preventDefault();void save({...config,drop:{...drop,ends:new Date(Date.now()+(hours*60+minutes)*60000).toISOString()}});}}>
 <h2>{t('Drop countdown','العد التنازلي للمجموعة')}</h2>
 <label>{t('English title','العنوان بالإنجليزية')}<input required maxLength={80} value={drop.en} onChange={e=>setDrop({...drop,en:e.target.value})}/></label>
 <label>{t('Arabic title','العنوان بالعربية')}<input required maxLength={80} value={drop.ar} onChange={e=>setDrop({...drop,ar:e.target.value})}/></label>
 <div className="form-grid">
 <label>{t('Hours','ساعات')}<input type="number" required min={0} max={8760} value={hours} onChange={e=>setHours(Number(e.target.value))}/></label>
 <label>{t('Minutes','دقائق')}<input type="number" required min={0} max={59} value={minutes} onChange={e=>setMinutes(Number(e.target.value))}/></label></div>
 <button disabled={busy||!(hours||minutes)} className="button dark">{t('Start countdown','بدء العد التنازلي')}</button>
 {config.drop.ends&&<><small>{new Date(config.drop.ends).toLocaleString()}</small><button className="button outline" type="button" disabled={busy} onClick={()=>void save({...config,drop:{...config.drop,ends:null}})}>{t('Turn off countdown','إيقاف العد التنازلي')}</button></>}</form>
 <form className="panel studio-form" onSubmit={e=>{e.preventDefault();void save({...config,hero});}}><h2>{t('Homepage carousel','صور واجهة المتجر')}</h2>
 <label>{t('Seconds per slide','مدة عرض الصورة بالثواني')}<input required type="number" min={2} max={60} step=".5" value={hero.seconds} onChange={e=>setHero({...hero,seconds:Number(e.target.value)})}/></label>
 <p>{t('Use up to five photos, or leave empty to feature your newest products.','اختر حتى خمس صور أو اترك القائمة فارغة لعرض أحدث المنتجات.')}</p>
 <div className="studio-slides">{hero.images.map((src,i)=><div className="studio-image" key={src+i}><img src={src} alt={String(i+1)}/><button aria-label={t('Remove photo','حذف الصورة')} type="button" onClick={()=>setHero({...hero,images:hero.images.filter((_,j)=>j!==i)})}><X size={16}/></button>{i>0&&<button type="button" className="move-photo" onClick={()=>{const images=[...hero.images];[images[i-1],images[i]]=[images[i],images[i-1]];setHero({...hero,images});}}>{t('Earlier','تقديم')}</button>}</div>)}</div>
 <PhotoPicker disabled={hero.images.length>=5} add={url=>setHero(h=>({...h,images:[...h.images,url].slice(0,5)}))}/>
 <button disabled={busy} className="button dark">{t('Save carousel','حفظ العرض')}</button></form></div>;
}
