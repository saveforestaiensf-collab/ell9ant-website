import {photoPreview} from '@/lib/photo-preview';
import type {Product} from '@/lib/types';
export function Garment({product,className=''}:{product:Pick<Product,'category'|'colour'|'images'|'name'> & {id?:string};className?:string}){
 if(product.images[0])return <img className={'product-photo '+className} loading="lazy" decoding="async" src={photoPreview(product.images[0],640)} srcSet={[256,640].map(w=>photoPreview(product.images[0],w as 256|640)+" "+w+"w").join(", ")} sizes="(max-width: 700px) 48vw, 360px" alt={product.name.en}/>;
 if(product.id==='sample-rock')return <img className={'product-photo '+className} src="/editorial/rock.webp" alt={product.name.en}/>;
 const jacket=product.category.includes('Jacket');const hoodie=product.category==='Hoodies';const polo=product.category==='Polos';
 const tone=jacket?'#535a42':hoodie?'#d5c9b3':polo?'#6b303e':'#262626';
 return <svg className={'garment '+className} viewBox="0 0 400 460" role="img" aria-label="Illustration — original product photo pending">
 <defs><filter id={'shadow-'+tone.replace('#','')} x="-30%" y="-20%" width="160%" height="160%"><feDropShadow dx="0" dy="16" stdDeviation="12" floodOpacity=".14"/></filter></defs>
 <ellipse cx="200" cy="411" rx="111" ry="10" fill="#000" opacity=".06"/>
 <g filter={`url(#shadow-${tone.replace('#','')})`} transform="rotate(-6 200 220)">
 <path d={jacket||hoodie?'M147 96 L109 116 L49 293 L89 311 L128 226 L120 386 Q200 402 280 386 L272 226 L311 311 L351 293 L291 116 L253 96 Z':'M148 100 L103 120 L47 202 L96 236 L126 199 L122 373 Q200 389 278 373 L274 199 L304 236 L353 202 L297 120 L252 100 Z'} fill={tone} stroke="#181818" strokeOpacity=".3" strokeWidth="2"/>
 {polo&&<><path d="M125 180H276V211H125zM125 254H276V285H125z" fill="#e6ded0"/><path d="M148 100L200 122L252 100L238 147L200 125L163 147Z" fill="#e9e2d6"/></>}
 {hoodie?<><path d="M148 100Q139 34 200 42Q261 34 253 100L224 135H177Z" fill="#c5b89f" stroke="#877c69" strokeWidth="2"/><path d="M165 96Q200 55 235 96L215 120H185Z" fill="#7b7366"/><path d="M176 124L174 203M224 124L226 203" stroke="#f4eddf" strokeWidth="3"/><path d="M161 274H239L259 332H141Z" fill="#bfb297" stroke="#b0a38e"/></>:<path d="M148 100Q200 146 252 100L242 94Q200 122 158 94Z" fill={polo?'#eee5d4':'#171917'}/>}
 {jacket&&<><path d="M200 121V390" stroke="#b2b2a2" strokeWidth="3"/><path d="M153 259L146 320M247 259L254 320" stroke="#262c22" strokeWidth="3"/><path d="M146 99L167 75L198 114L230 75L254 99" fill="#657050" stroke="#333d2b" strokeWidth="2"/><path d="M226 170l13-15 13 15-12-5z" fill="#dedcca"/></>}
 {!jacket&&!hoodie&&!polo&&<><circle cx="200" cy="232" r="58" fill="none" stroke="#9a977d" strokeWidth="2"/><circle cx="200" cy="232" r="49" fill="none" stroke="#6f7266" strokeWidth="9"/><path d="M209 172L175 235H202L186 288L231 218H205Z" fill="#c7c2a2"/><text x="200" y="164" textAnchor="middle" fill="#d9d1b8" fontFamily="Georgia" fontSize="17" letterSpacing="6">VINTAGE</text></>}
 <path d="M135 143L143 352M264 143L256 352" stroke="#fff" opacity=".07" strokeWidth="3"/>
 </g></svg>;
}
