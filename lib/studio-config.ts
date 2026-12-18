import {z} from 'zod';
import type {Product} from './types';

export const photoSource=z.union([
  z.string().regex(/^\/(?:api\/images\/[a-zA-Z0-9-]+\.(?:jpg|png|webp)|products\/instagram\/[a-zA-Z0-9_-]+\.webp)$/),
  z.string().max(2048).url().startsWith('https://')
]);
const name=z.string().trim().min(1).max(80);
const category=z.object({id:name,name,ar:z.string().trim().max(80),cover:z.union([photoSource,z.literal('')])});
const preset=z.object({id:name,name,values:z.array(z.string().trim().min(1).max(30)).min(1).max(20)});
export const studioSchema=z.object({
  categories:z.array(category).max(150), presets:z.array(preset).max(100),
  hero:z.object({seconds:z.number().min(2).max(60),images:z.array(photoSource).max(5)}),
  drop:z.object({ends:z.string().datetime().nullable(),en:name,ar:name})
}).superRefine((s,ctx)=>{
  for(const list of [s.categories,s.presets]){
    if(new Set(list.map(x=>x.id)).size!==list.length || new Set(list.map(x=>x.name.toLowerCase())).size!==list.length)
      ctx.addIssue({code:'custom',message:'Use a unique name for each entry.'});
  }
});
export type StudioConfig=z.infer<typeof studioSchema>;
export function initialStudio(products:Product[]):StudioConfig {
  const labels:Record<string,string>={'T-shirts':'تيشرتات','Jackets & Outdoor':'سترات خارجية',Polos:'بولو',Hoodies:'هوديز',Sweatshirts:'سويت شيرت',Fleece:'فليس',Trousers:'سراويل',Tops:'قطع علوية'};
  const names=[...new Set([...Object.keys(labels),...products.map(p=>p.category)])];
  return {categories:names.map((name,i)=>({id:'cat-'+i,name,ar:labels[name]??'',cover:''})),presets:[{id:'standard',name:'Standard sizes',values:['S','M','L','XL']}],hero:{seconds:6.5,images:[]},drop:{ends:null,en:'New drop',ar:'مجموعة جديدة'}};
}
