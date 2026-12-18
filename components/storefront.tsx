'use client';
import {NewArrivalsCarousel,ProductGallery} from './product-showcase';
import {BrandLogo} from './brand-logo';
import Link from 'next/link';import {useRouter} from 'next/navigation';import {useEffect,useState} from 'react';
import {ArrowUpRight,ArrowRight,ShoppingBag,Search,Menu,X,Plus,Minus,Check,Truck,Package,Globe,Instagram,SlidersHorizontal,ShieldCheck,ArrowLeft,Trash2} from 'lucide-react';
import {useShop,money} from './provider';import {Garment} from './garment';import type {Product} from '@/lib/types';
export function Header(){const {t,cart,toggleLocale,locale}=useShop();const [open,setOpen]=useState(false);return <>
 <header className="header"><Link href="/" className="wordmark" aria-label="ELL9ANT home"><BrandLogo/></Link><nav id="store-navigation" className={open?'nav is-open':'nav'} onClick={()=>setOpen(false)}><Link href="/shop">{t('Shop the collection','تسوق المجموعة')}</Link><Link href="/#categories">{t('Categories','الفئات')}</Link><Link href="/#story">{t('Our story','قصتنا')}</Link></nav><div className="header-actions"><button className="language" lang={locale==='en'?'ar':'en'} onClick={toggleLocale}><Globe size={15}/>{locale==='en'?'العربية':'English'}</button><Link href="/shop" className="icon-button search-icon" aria-label={t('Search products','البحث عن المنتجات')}><Search size={20}/></Link><Link href="/bag" className="bag-link" aria-label={t('Shopping bag','حقيبة التسوق')}><ShoppingBag size={20}/><span>{cart.reduce((s,i)=>s+i.quantity,0)}</span></Link><button className="mobile-menu icon-button" onClick={()=>setOpen(!open)} aria-label={t("Menu","القائمة")} aria-expanded={open} aria-controls="store-navigation">{open?<X/>:<Menu/>}</button></div></header></>;}
export function Footer(){const {t}=useShop();return <footer className="store-footer"><div className="footer-top"><div><Link href="/" className="wordmark"><BrandLogo/></Link><p>{t('Good pieces. Better stories.','قطع مميزة. وقصص تستحق أن تُروى.')}</p></div><div><span className="eyebrow">{t('EXPLORE','اكتشف')}</span><Link href="/shop">{t('The collection','المجموعة')}</Link><Link href="/#story">{t('About ELL9ANT','عن ELL9ANT')}</Link></div><div><span className="eyebrow">{t('LET’S CONNECT','لنبقَ على تواصل')}</span><a href="https://www.instagram.com/ell9ant/" target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={14}/></a><Link href="/info">{t('Delivery & store information','التوصيل ومعلومات المتجر')}</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} ELL9ANT</span><span>{t('CURATED IN ALGERIA. WORN YOUR WAY.','مختارة في الجزائر. بإطلالتك الخاصة.')}</span><Link href="/admin">{t('Store studio','إدارة المتجر')}</Link></div></footer>;}
function ProductCard({p,index=0}:{p:Product;index?:number}){const {locale,t}=useShop();return <Link href={'/product/'+p.id} className="product-card"><div className={'product-art tone-'+index%4}><span className="product-label">{Object.values(p.stock).every(n=>n===0)?t('SOLD OUT','نفدت الكمية'):t('JUST ADDED','وصل حديثاً')}</span><Garment product={p}/><span className="card-arrow"><ArrowUpRight size={19}/></span></div><div className="product-meta"><span>{p.sizes.join(' / ')}</span></div><div className="product-title"><h3>{p.name[locale]}</h3><strong>{p.price!==null?money(p.price,locale):t('Price pending','السعر قيد التحديد')}</strong></div></Link>;}
function Home() {
 const batchSize=6;
 const [visibleCount,setVisibleCount]=useState(batchSize);
 const {t,products,loading,error,studio,locale}=useShop();
 return <>
   <NewArrivalsCarousel/>
   <details id="categories" className="category-picker">
     <summary>{t('Browse categories','تصفّح الفئات')} <Plus size={16}/></summary>
     <nav aria-label={t('Shop by category','تسوق حسب الفئة')}>
       {studio?.categories.map(c=><Link key={c.id} href={'/shop?category='+encodeURIComponent(c.name)}>
         {c.cover&&<img src={c.cover} width={42} height={42} style={{objectFit:'cover',borderRadius:8}} alt=""/>}{locale==='ar'&&c.ar?c.ar:c.name} <ArrowUpRight size={16}/></Link>)}
     </nav>
   </details>
 <section className="section collection"><div className="section-heading"><div><h2>{t('Featured pieces','قطع مختارة')}</h2></div><Link className="text-link" href="/shop">{t('Explore all pieces','اكتشف كل القطع')}<ArrowUpRight size={17}/></Link></div>{loading?<div className="loading-block">{t('Opening the collection…','جارٍ تحميل المجموعة…')}</div>:error?<p className="error">{error}</p>:<><div id="featured-pieces-grid" className="product-grid">{products.slice(0,visibleCount).map((p,i)=><ProductCard key={p.id} p={p} index={i}/>)}</div>
 {visibleCount<products.length&&<div style={{textAlign:'center',marginBlockStart:28}}>
   <button className="button outline" aria-controls="featured-pieces-grid" onClick={()=>setVisibleCount(count=>count+batchSize)}>{t('Show more','عرض المزيد')}<Plus size={16}/></button>
 </div>}</>}</section>
 <section id="story" className="story"><div className="story-photo" aria-hidden="true"/><div className="story-copy"><span className="eyebrow">{t('MORE THAN A STORE','أكثر من مجرد متجر')}</span><h2>{t('For people who wear','لمن يرتدون')}<br/><em>{t('their own story.','قصتهم الخاصة.')}</em></h2><p>{t('ELL9ANT is a space for people who appreciate vintage. From a favourite graphic tee to an outdoor layer, we believe personal style starts with a piece that feels like you.','ELL9ANT مساحة لمن يقدّرون الفينتاج. من تيشرت بطباعة مميزة إلى سترة خارجية، نؤمن أن الأسلوب الشخصي يبدأ بقطعة تشبهك.')}</p><a className="text-link" href="https://www.instagram.com/ell9ant/" target="_blank" rel="noreferrer">{t('Follow the story','تابع القصة')}<Instagram size={17}/></a></div></section>
 <section className="benefits"><div><Package/><span><b>{t('The details matter','التفاصيل تصنع الفرق')}</b><small>{t('Photos, measurements & condition','صور، قياسات وحالة القطعة')}</small></span></div><div><Truck/><span><b>{t('Your delivery, your way','التوصيل بالطريقة التي تناسبك')}</b><small>{t('Home or available pickup desk','إلى المنزل أو مكتب الاستلام المتاح')}</small></span></div><div><ShieldCheck/><span><b>{t('Pay on delivery','الدفع عند الاستلام')}</b><small>{t('Review your total before ordering','راجع المبلغ قبل إرسال الطلب')}</small></span></div></section></>;}
function Shop(){const {studio,products,t,locale,loading,error}=useShop();const [search,setSearch]=useState('');const [category,setCategory]=useState('All');const [sort,setSort]=useState('new');useEffect(()=>{setCategory(new URLSearchParams(location.search).get('category')??'All');},[]);const categories=['All',...new Set(products.map(p=>p.category))];const filtered=products.filter(p=>(category==='All'||p.category===category)&&[p.name.en,p.name.ar,p.brand].some(s=>s.toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>sort==='low'?(a.price??0)-(b.price??0):sort==='high'?(b.price??0)-(a.price??0):0);const catLabel=(s:string)=>(locale==='ar'&&studio?.categories.find(c=>c.name===s)?.ar)||({All:t('All pieces','كل القطع'),'T-shirts':t('T-shirts','تيشرتات'),'Jackets & Outdoor':t('Outdoor','سترات خارجية'),Polos:t('Polos','بولو'),Hoodies:t('Hoodies','هوديز')}[s]??s);return <section className="section shop"><div className="page-intro"><span className="eyebrow">ELL9ANT / {t('THE COLLECTION','المجموعة')}</span><h1>{t('Find your kind of different.','اكتشف ما يميزك.')}</h1><p>{t('Browse vintage pieces from ELL9ANT.','تصفّح قطع الفينتاج من ELL9ANT.')}</p></div><div className="shop-tools"><div className="tabs">{categories.map(c=><button className={category===c?'active':''} onClick={()=>setCategory(c)} key={c}>{catLabel(c)}</button>)}</div><label className="search-field"><Search size={17}/><input aria-label={t('Search collection','البحث في المجموعة')} placeholder={t('Search pieces…','ابحث عن قطعة…')} value={search} onChange={e=>setSearch(e.target.value)}/></label></div><div className="results-bar"><span>{filtered.length} {t('pieces to explore','قطع للاكتشاف')}</span><label><SlidersHorizontal size={14}/><select aria-label={t('Sort products','ترتيب المنتجات')} value={sort} onChange={e=>setSort(e.target.value)}><option value="new">{t('Featured','مختارة')}</option><option value="low">{t('Price: low to high','السعر: من الأقل للأعلى')}</option><option value="high">{t('Price: high to low','السعر: من الأعلى للأقل')}</option></select></label></div>{error?<p className="error">{error}</p>:loading?<p>{t('Loading…','جارٍ التحميل…')}</p>:filtered.length?<div className="product-grid">{filtered.map((p,i)=><ProductCard p={p} index={i} key={p.id}/>)}</div>:<div className="empty"><Search/><h2>{t('No pieces found','لم نعثر على قطع')}</h2><button className="button" onClick={()=>{setSearch('');setCategory('All');}}>{t('Clear filters','مسح الفلاتر')}</button></div>}</section>;}
function ProductDetail({id}:{id:string}){const {products,t,locale,add,loading}=useShop();const p=products.find(p=>p.id===id);const [size,setSize]=useState('');const router=useRouter();if(loading)return <div className="section loading-block">{t('Loading piece…','جارٍ التحميل…')}</div>;if(!p)return <div className="section empty"><h1>{t('This piece is unavailable','هذه القطعة غير متاحة')}</h1><Link href="/shop">{t('Back to collection','العودة للمجموعة')}</Link></div>;const chosen=size||p.sizes.find(s=>p.stock[s]>0)||p.sizes[0];const available=p.price!==null&&p.price>0&&(p.stock[chosen]??0)>0;return <section className="section"><Link href="/shop" className="back-link"><ArrowLeft size={15}/>{t('Back to the collection','العودة للمجموعة')}</Link><div className="product-detail"><ProductGallery key={p.id} product={p}/><div className="detail-copy"><span className="eyebrow">{p.brand}</span><h1>{p.name[locale]}</h1><div className="detail-price">{p.price===null?t('Price pending','السعر قيد التحديد'):money(p.price,locale)}<span>{t('Cash on delivery','الدفع عند الاستلام')}</span></div><p style={{whiteSpace:"pre-line"}} dir="auto">{p.description[locale]}</p><div className="detail-line"><span>{t('Colour','اللون')}</span><b>{p.colour??'—'}</b></div><div className="size-header"><span>{t('Select size','اختر المقاس')}</span><span>{p.measurements||t('Measurements pending','القياسات قيد الإضافة')}</span></div><div className="sizes">{p.sizes.map(s=><button key={s} disabled={!p.stock[s]} className={s===chosen?'selected':''} onClick={()=>setSize(s)}>{s}</button>)}</div><button className="button dark wide" disabled={!available} onClick={()=>{add(p.id,chosen);router.push('/checkout');}}>{available?t('Order now','اطلب الآن'):p.price===null?t('Price pending','السعر قيد التحديد'):t('Sold out','نفدت الكمية')}<ArrowRight size={17}/></button>{available&&<button className="button outline wide" onClick={()=>add(p.id,chosen)}><ShoppingBag size={18}/>{t('Add to bag','أضف إلى الحقيبة')}</button>}<div className="product-notes"><div><Truck size={18}/>{t('Select your wilaya at checkout for delivery options.','اختر الولاية أثناء الطلب لمعرفة خيارات التوصيل.')}</div><div><Package size={18}/>{t('Condition','الحالة')}: {p.condition}</div></div></div></div></section>;}
function Bag(){const {cart,products,t,locale,update}=useShop();const lines=cart.map(i=>({...i,p:products.find(p=>p.id===i.productId)}));const total=lines.reduce((s,i)=>s+(i.p?.price??0)*i.quantity,0);return <section className="section bag-page"><span className="eyebrow">{t('YOUR NEXT CHAPTER','فصلك القادم')}</span><h1>{t('The shopping bag.','حقيبة اختياراتك.')}</h1>{!cart.length?<div className="empty"><ShoppingBag size={40}/><h2>{t('A little empty. A lot of possibilities.','حقيبتك فارغة، والاختيارات كثيرة.')}</h2><Link className="button dark" href="/shop">{t('Explore the collection','اكتشف المجموعة')}<ArrowUpRight size={17}/></Link></div>:<div className="checkout-grid"><div>{lines.map(i=><div className="bag-item" key={i.productId+i.size}><div className="bag-art">{i.p&&<Garment product={i.p}/>}</div><div className="bag-item-copy"><span className="eyebrow">{i.p?.brand}</span><Link href={'/product/'+i.productId}><h3>{i.p?.name[locale]??t('Unavailable product','منتج غير متاح')}</h3></Link><p>{t('Size','المقاس')}: {i.size}</p><div className="quantity"><button onClick={()=>update(i.productId,i.size,i.quantity-1)} aria-label="Decrease quantity"><Minus size={14}/></button><span>{i.quantity}</span><button disabled={i.quantity>=(i.p?.stock[i.size]??0)} onClick={()=>update(i.productId,i.size,i.quantity+1)} aria-label="Increase quantity"><Plus size={14}/></button></div></div><div className="bag-item-end"><strong>{money((i.p?.price??0)*i.quantity,locale)}</strong><button className="icon-button" onClick={()=>update(i.productId,i.size,0)} aria-label={t('Remove item','حذف القطعة')}><Trash2 size={17}/></button></div></div>)}</div><aside className="summary"><span className="eyebrow">{t('THE SUMMARY','ملخص الطلب')}</span><h2>{t('Almost yours.','أصبحت أقرب إليك.')}</h2><div className="summary-line"><span>{t('Subtotal','المجموع الفرعي')}</span><b>{money(total,locale)}</b></div><div className="summary-line"><span>{t('Delivery','التوصيل')}</span><span>{t('Calculated at checkout','يُحسب عند إتمام الطلب')}</span></div><Link href="/checkout" className="button dark wide">{t('Continue to checkout','متابعة الطلب')}<ArrowRight size={17}/></Link></aside></div>}</section>;}
function Checkout(){
 const {t,locale,cart,products,rates,clear,refresh,loading}=useShop();
 const router=useRouter();
 const [wilaya,setWilaya]=useState('');
 const [commune,setCommune]=useState('');
 const [deskChoice,setDeskChoice]=useState('');
 const [method,setMethod]=useState<'home'|'desk'>('home');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [key,setKey]=useState('');
 useEffect(()=>setKey(crypto.randomUUID()),[]);
 const rate=rates.find(r=>r.code===wilaya);
 const type=rate?.[method]==null && rate?.[method==='home'?'desk':'home']!=null ? (method==='home'?'desk':'home') : method;
 const desk=rate?.desks.find(d=>JSON.stringify([d.commune,d.name])===deskChoice);
 const fee=rate?.[type];
 const subtotal=cart.reduce((s,i)=>s+(products.find(p=>p.id===i.productId)?.price??0)*i.quantity,0);
 const total=fee==null?null:subtotal+fee;
 const unavailable=cart.some(i=>(products.find(p=>p.id===i.productId)?.stock[i.size]??0)<i.quantity);
 async function submit(event:React.FormEvent<HTMLFormElement>){
   event.preventDefault();
   if(busy || fee==null || total==null || (type==='desk'&&!desk))return;
   setBusy(true);setError('');
   const form=new FormData(event.currentTarget);
   try{
     const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
       requestKey:key,locale,items:cart,quote:{shipping:fee,total},
       customer:{name:form.get('name'),phone:String(form.get('phone')).replace(/[\s()-]/g,''),wilaya,
         commune:type==='desk'?desk?.commune:commune,deskName:type==='desk'?desk?.name:undefined,deliveryType:type,address:form.get('address')??''}
     })});
     const result=await response.json();
     if(!response.ok){
       await refresh();
       throw new Error(result.error==='Review the updated delivery fee and total before confirming.'
         ? t('Prices changed. Review the new total and confirm again.','تغيّرت الأسعار. راجع المجموع الجديد ثم أكّد الطلب.') : result.error);
     }
     sessionStorage.setItem('ell-order',JSON.stringify(result));clear();await refresh();router.push('/thank-you');
   }catch(e){setError(e instanceof Error?e.message:'Order failed.');}finally{setBusy(false);}
 }
 if(!cart.length)return <section className="section empty"><ShoppingBag/><h1>{t('Your bag is empty','حقيبتك فارغة')}</h1><Link className="button dark" href="/shop">{t('Browse pieces','تصفح القطع')}</Link></section>;
 return <section className="section">
   <Link className="back-link" href="/bag"><ArrowLeft size={16}/>{t('Back to bag','العودة للحقيبة')}</Link>
   <div className="page-intro compact"><span className="eyebrow">{t('ONE LAST STEP','خطوة أخيرة')}</span><h1>{t('Make it yours.','اجعلها جزءاً من قصتك.')}</h1></div>
   <div className="checkout-grid"><form className="checkout-form" onSubmit={submit}>
     <h2><span className="step-number">01</span>{t('Your details','معلوماتك')}</h2>
     <div className="form-grid">
       <label>{t('Full name','الاسم الكامل')}<input name="name" required minLength={3} maxLength={100} autoComplete="name" placeholder={t('Your full name','اسمك الكامل')}/></label>
       <label>{t('Phone number','رقم الهاتف')}<input name="phone" dir="ltr" required type="tel" autoComplete="tel" placeholder="05 / 06 / 07…" pattern="(0[567][0-9]{8}|\+213[567][0-9]{8})"/></label>
     </div>
     <h2><span className="step-number">02</span>{t('World Express delivery','التوصيل مع World Express')}</h2>
     <label>{t('Wilaya','الولاية')}<select required value={wilaya} onChange={e=>{setWilaya(e.target.value);setCommune('');setDeskChoice('');}}>
       <option value="">{t('Select wilaya','اختر الولاية')}</option>
       {rates.map(r=><option key={r.code} value={r.code} disabled={r.home==null && r.desk==null}>{r.code} — {r.name[locale]}</option>)}
     </select></label>
     {!loading && !rates.length && <p className="notice" role="alert">{t('World Express rates are temporarily unavailable.','تعذّر جلب أسعار World Express مؤقتاً.')} <button className="text-link" type="button" onClick={()=>void refresh()}>{t('Retry','إعادة المحاولة')}</button></p>}
     <div className="delivery-types">{(['home','desk'] as const).map(value=><button type="button" key={value} disabled={rate?.[value]==null}
       aria-pressed={type===value && fee!=null} className={type===value && fee!=null?'selected':''} onClick={()=>setMethod(value)}>
       {value==='home'?<Truck size={20}/>:<Package size={20}/>}<span><b>{value==='home'?t('Home delivery','إلى المنزل'):t('Pickup desk','مكتب الاستلام')}</b>
       <small>{!rate?t('Select wilaya first','اختر الولاية أولاً'):rate[value]==null?t('Unavailable','غير متاح'):money(rate[value]!,locale)}</small></span>
       {type===value && fee!=null && <Check size={16}/>}</button>)}</div>
     {type==='home'?<>
       <label>{t('Commune','البلدية')}<select required disabled={fee==null} value={commune} onChange={e=>setCommune(e.target.value)}>
         <option value="">{t('Select commune','اختر البلدية')}</option>{rate?.communes.map(c=><option key={c}>{c}</option>)}
       </select></label>
       <label>{t('Full address','العنوان الكامل')}<textarea name="address" autoComplete="street-address" required minLength={5} maxLength={255} placeholder={t('Street, building, floor and nearby landmark','الشارع، المبنى، الطابق وأقرب معلم')}/></label>
     </>:<label>{t('Pickup office','مكتب الاستلام')}<select required disabled={fee==null} value={deskChoice} onChange={e=>setDeskChoice(e.target.value)}>
         <option value="">{t('Select a World Express office','اختر مكتب World Express')}</option>
         {rate?.desks.map(d=>{const id=JSON.stringify([d.commune,d.name]);return <option key={id} value={id}>{d.name===d.commune?d.name:d.name+' — '+d.commune}</option>;})}
       </select>{desk?.address && <small>{desk.address}</small>}</label>}

     {error&&<p className="error" role="alert">{error}</p>}
     {unavailable&&<Link href="/bag" className="text-link">{t('Update your bag: an item is unavailable.','حدّث حقيبتك: إحدى القطع غير متاحة.')}</Link>}
     <button className="button dark wide" disabled={unavailable||busy||total==null||!key||(type==='desk'?!desk:!rate?.communes.includes(commune))} type="submit">{busy?t('Saving order…','جارٍ حفظ الطلب…'):t('Place order','إرسال الطلب')}<ArrowRight size={18}/></button>
   </form><aside className="summary checkout-summary"><span className="eyebrow">{t('YOUR SELECTION','اختياراتك')}</span>
     {cart.map(i=>{const p=products.find(p=>p.id===i.productId);return <div className="summary-product" key={i.productId+i.size}><div>{p&&<Garment product={p}/>}</div><span><b>{p?.name[locale]}</b><small>{i.size} · {t('Qty','الكمية')} {i.quantity}</small></span><strong>{money((p?.price??0)*i.quantity,locale)}</strong></div>;})}
     <div className="summary-line"><span>{t('Subtotal','المجموع الفرعي')}</span><b>{money(subtotal,locale)}</b></div>
     <div className="summary-line"><span>{t('Delivery','التوصيل')}</span><b>{fee==null?'—':money(fee,locale)}</b></div>
     <div className="summary-total" aria-live="polite"><span>{t('Total','المجموع')}</span><b>{total==null?'—':money(total,locale)}</b></div>
     <p><ShieldCheck size={16}/>{t('Cash on delivery. No online payment.','الدفع عند الاستلام. لا دفع إلكتروني.')}</p>
   </aside></div>
 </section>;
}
function ThankYou(){const {t,locale}=useShop();const [order,setOrder]=useState<{id:string;total:number}|null>(null);useEffect(()=>{try{setOrder(JSON.parse(sessionStorage.getItem('ell-order')??'null'));}catch{}},[]);return <section className="section confirmation"><div className="success-icon"><Check size={32}/></div><span className="eyebrow">{t('ORDER RECEIVED','تم استلام الطلب')}</span><h1>{t('A good find. A great start.','اختيار مميز. وبداية جميلة.')}</h1><p>{t('We received your order and will contact you to confirm delivery.','استلمنا طلبك وسنتواصل معك لتأكيد التوصيل.')}</p>{order&&<div className="order-receipt"><span>{order.id}</span><strong>{money(order.total,locale)}</strong></div>}<div className="button-row"><Link className="button dark" href="/shop">{t('Keep exploring','متابعة التصفح')}</Link></div></section>;}
function Info(){const {t}=useShop();return <section className="section info-page"><span className="eyebrow">ELL9ANT</span><h1>{t('A few useful details.','معلومات تهمك.')}</h1><h2>{t('Delivery','التوصيل')}</h2><p>{t('Choose a wilaya at checkout to see World Express home delivery and available pickup desks with their prices.','اختر الولاية عند الطلب لعرض أسعار التوصيل إلى المنزل ومكاتب World Express المتاحة.')}</p><h2>{t('Orders & returns','الطلبات والإرجاع')}</h2><p>{t('Contact ELL9ANT on Instagram for order and return enquiries.','تواصل معنا عبر إنستغرام للاستفسار عن الطلبات والإرجاع.')}</p><h2>{t('Your information','معلوماتك')}</h2><p>{t('We use your contact and delivery details to confirm your order and arrange delivery with World Express.','نستخدم بيانات الاتصال والتوصيل لتأكيد طلبك وترتيب شحنه مع World Express.')}</p><a className="text-link" href="https://www.instagram.com/ell9ant/" target="_blank" rel="noreferrer">@ell9ant <ArrowUpRight size={16}/></a></section>;}
export function Storefront({view='home',id=''}:{view?:string;id?:string}){return <><Header/><main>{view==='home'?<Home/>:view==='shop'?<Shop/>:view==='product'?<ProductDetail id={id}/>:view==='bag'?<Bag/>:view==='checkout'?<Checkout/>:view==='thank-you'?<ThankYou/>:<Info/>}</main><Footer/></>;}
