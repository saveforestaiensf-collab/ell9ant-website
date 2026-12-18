'use client';

import {photoPreview} from '@/lib/photo-preview';
import Link from 'next/link';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {ArrowUpRight, ChevronLeft, ChevronRight, Expand, Pause, Play, X, ZoomIn, ZoomOut} from 'lucide-react';
import type {Product} from '@/lib/types';
import {Garment} from './garment';
import {money, useShop} from './provider';

export function NewArrivalsCarousel() {
  const {products, loading, t, locale,studio} = useShop();
  const pieces = products.filter(p => !p.sample && p.images.length && p.sizes.some(s => p.stock[s] > 0));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const custom=studio?.hero.images??[];
  const count = custom.length || pieces.length;
  const position = count ? index % count : 0;
  const piece = custom.length ? undefined : pieces[position];
  const photo=custom[position]??piece?.images[0];
  const [now,setNow]=useState(0);
  const deadline=studio?.drop.ends?Date.parse(studio.drop.ends):0;
  useEffect(()=>{
    if(!deadline)return;
    setNow(Date.now());
    if(deadline<=Date.now())return;
    const timer=setInterval(()=>{const time=Date.now();setNow(time);if(time>=deadline)clearInterval(timer);},1000);
    return ()=>clearInterval(timer);
  },[deadline]);
  const left=Math.max(0,Math.ceil((deadline-now)/1000));
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (count < 2 || paused || hover || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, (studio?.hero.seconds??6.5)*1000);
    return () => window.clearInterval(timer);
  }, [count, paused, hover, reducedMotion,studio?.hero.seconds]);

  function move(step: number) {
    setPaused(true);
    setIndex((position + step + count) % count);
  }
  return <section className="arrival-showcase" aria-label={t('New arrivals', 'وصل حديثاً')}
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
    {photo && <div className="arrival-photo">
      <img className="arrival-atmosphere" src={photoPreview(photo,256)} alt="" aria-hidden="true"/>
      <img className="arrival-garment" src={photoPreview(photo,1080)} alt={piece?.name[locale]??t("Collection","المجموعة")} fetchPriority="high"/>
    </div>}
    <div className="arrival-copy">
      {studio&&now>0&&left>0&&<span className="studio-clock">{studio.drop[locale]} <bdi dir="ltr">{[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(v=>String(v).padStart(2,'0')).join(':')}</bdi></span>}
      <span className="arrival-kicker">{t('New arrivals','وصل حديثاً')}</span>
      <div className="arrival-title" key={piece?.id}>
        <h1>{piece?.name[locale] ?? t('Shop the collection','تسوّق المجموعة')}</h1>
        {piece && <p><bdi>{piece.brand}</bdi><span> / </span>{money(piece.price!, locale)}</p>}
      </div>
      {!loading && <Link className="lookbook-action" href={piece ? '/product/' + piece.id : '/shop'} onFocus={()=>setPaused(true)}>
        {piece ? t('Shop this piece','تسوّق هذه القطعة') : t('Shop the collection','تسوّق المجموعة')}<ArrowUpRight size={17}/>
      </Link>}
      {count > 1 && <div className="arrival-controls">
        <button onClick={() => move(-1)} aria-label={t('Previous arrival','القطعة السابقة')}><ChevronLeft/></button>
        <span dir="ltr">{String(position+1).padStart(2,'0')} / {String(count).padStart(2,'0')}</span>
        <button onClick={() => move(1)} aria-label={t('Next arrival','القطعة التالية')}><ChevronRight/></button>
        {!reducedMotion && <button onClick={() => setPaused(!paused)} aria-label={paused?t('Play slideshow','تشغيل العرض'):t('Pause slideshow','إيقاف العرض مؤقتاً')}>{paused?<Play/>:<Pause/>}</button>}
      </div>}
    </div>
  </section>;
}

export function ProductGallery({product}: {product:Product}) {
  const {t,locale} = useShop();
  const [index,setIndex] = useState(0);
  const [viewerOpen,setViewerOpen]=useState(false);
  const [zoomed,setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const touch = useRef<{x:number;y:number}|null>(null);
  const images = product.images.length ? product.images : product.id==='sample-rock' ? ['/editorial/rock.webp'] : [];
  const count = images.length;
  const position = Math.min(index, count-1);
  const photo = images[position];
  const title = product.name[locale];
  const closeLabel = t('Close photo viewer','إغلاق عارض الصور');
  function select(i:number) {
    setZoomed(false);
    setIndex((i + count) % count);
    viewport.current?.scrollTo(0,0);
  }
  function controls() {
    return count>1 && <>
      <button className="gallery-arrow prev" aria-label={t('Previous photo','الصورة السابقة')} onClick={()=>select(position-1)}><ChevronLeft/></button>
      <button className="gallery-arrow next" aria-label={t('Next photo','الصورة التالية')} onClick={()=>select(position+1)}><ChevronRight/></button>
    </>;
  }
  if (!photo) return <div className="detail-art"><Garment product={product}/></div>;
  return <div className="piece-gallery" style={{'--gallery-photo': `url("${photoPreview(photo,256)}")`} as CSSProperties}>
    <div className="gallery-stage">
      <button className="gallery-open" aria-label={t('Enlarge product photo','تكبير صورة المنتج')}
        onPointerMove={event=>{
          if(event.pointerType!=='mouse')return;
          const box=event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty('--point',((event.clientX-box.left)/box.width*100)+'% '+((event.clientY-box.top)/box.height*100)+'%');
        }} onClick={()=>{setZoomed(false);setViewerOpen(true);dialog.current?.showModal();}}>
        <img src={photoPreview(photo,640)} srcSet={photoPreview(photo,640)+" 640w, "+photoPreview(photo,1080)+" 1080w"} sizes="(max-width: 700px) 94vw, 600px" decoding="async" alt={title}/>
      </button>
      <div className="gallery-indicator"><span dir="ltr">{position+1} / {count}</span><Expand size={16}/></div>
      {controls()}
    </div>
    {count>1 && <div className="gallery-thumbnails">{images.map((src,i)=>
      <button key={src+i} aria-label={t('Show photo ','عرض الصورة ')+(i+1)} aria-pressed={i===position} onClick={()=>select(i)}>
        <img src={photoPreview(src,96)} loading="lazy" decoding="async" alt=""/>
      </button>)}</div>}
    <dialog onClose={()=>setViewerOpen(false)} ref={dialog} className="photo-dialog" aria-label={title} onClick={e=>{if(e.target===dialog.current)dialog.current?.close();}}
      onKeyDown={e=>{
        if(count<2 || !['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const step=e.key==='ArrowRight'?1:-1;
        select(position+(locale==='ar'?-step:step));
      }}>
      <div className="viewer-frame">
        <div className="viewer-bar"><span dir="ltr">{position+1} / {count}</span>
          <button aria-label={zoomed?t('Zoom out','تصغير'):t('Zoom in','تكبير')} aria-pressed={zoomed} onClick={()=>setZoomed(!zoomed)}>{zoomed?<ZoomOut/>:<ZoomIn/>}</button>
          <button autoFocus aria-label={closeLabel} onClick={()=>dialog.current?.close()}><X/></button>
        </div>
        <div ref={viewport} className={'viewer-photo'+(zoomed?' magnified':'')}
          onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}}
          onTouchEnd={e=>{
            const start=touch.current; touch.current=null;
            if(!start||zoomed||count<2)return;
            const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
            if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)select(position+((dx<0)===(locale==='en')?1:-1));
          }}>
          {viewerOpen&&<img src={zoomed?photo:photoPreview(photo,1080)} alt={title} draggable={false}/>}
        </div>
        {controls()}
      </div>
    </dialog>
  </div>;
}
