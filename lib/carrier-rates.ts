import {z} from 'zod';
import type {PickupDesk, Rate} from './types.ts';

const id = z.union([z.number(), z.string().regex(/^\d+$/)]).transform(Number).pipe(z.number().int().positive());
const name = z.string().trim().min(1);
const wilaya = z.object({wilaya_id:id, wilaya_name:name});
const amount = z.union([z.string(),z.number(),z.null()]).transform(value => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
});
const fee = z.object({wilaya_id:id, tarif:amount, tarif_stopdesk:amount});
const commune = z.object({wilaya_id:id, nom:name, is_active:z.union([z.literal(0),z.literal(1),z.literal('0'),z.literal('1')])});
const office = z.object({code_wilaya:id, name, commune:name, adresse:z.string().nullish()});
const directory = z.object({
  other_desks:z.array(office),
  my_desk:z.object({hub_name:name,location:z.object({wilaya:name,commune:name,adresse:z.string().nullish()})}).nullish()
});
const arabicNames = 'أدرار|الشلف|الأغواط|أم البواقي|باتنة|بجاية|بسكرة|بشار|البليدة|البويرة|تمنراست|تبسة|تلمسان|تيارت|تيزي وزو|الجزائر|الجلفة|جيجل|سطيف|سعيدة|سكيكدة|سيدي بلعباس|عنابة|قالمة|قسنطينة|المدية|مستغانم|المسيلة|معسكر|ورقلة|وهران|البيض|إليزي|برج بوعريريج|بومرداس|الطارف|تندوف|تيسمسيلت|الوادي|خنشلة|سوق أهراس|تيبازة|ميلة|عين الدفلى|النعامة|عين تموشنت|غرداية|غليزان|تيميمون|برج باجي مختار|أولاد جلال|بني عباس|عين صالح|عين قزام|تقرت|جانت|المغير|المنيعة'.split('|');

export function buildCarrierRates(wilayas:unknown, fees:unknown, communes:unknown, offices:unknown): Rate[] {
  const regions=z.array(wilaya).nonempty().parse(wilayas);
  const tariffs=z.object({livraison:z.array(fee).nonempty()}).parse(fees).livraison;
  const towns=(Array.isArray(communes) ? z.array(commune).parse(communes) : Object.values(z.record(z.string(),commune).parse(communes)));
  const {my_desk,other_desks}=directory.parse(offices);
  const ownRegion=regions.find(r=>r.wilaya_name.localeCompare(my_desk?.location.wilaya??'', 'fr',{sensitivity:'base'})===0);
  if(my_desk && ownRegion) other_desks.push({code_wilaya:ownRegion.wilaya_id,name:my_desk.hub_name,commune:my_desk.location.commune,adresse:my_desk.location.adresse});
  return regions.sort((a,b)=>a.wilaya_id-b.wilaya_id).map(({wilaya_id, wilaya_name})=>{
    const tariff=tariffs.find(row=>row.wilaya_id===wilaya_id);
    const activeTowns=towns.filter(row=>row.wilaya_id===wilaya_id && Number(row.is_active)===1);
    const desks:PickupDesk[]=[];
    for(const office of other_desks.filter(row=>row.code_wilaya===wilaya_id)){
      if(!desks.some(d=>d.name===office.name && d.commune===office.commune)){
        desks.push({name:office.name,commune:office.commune,address:office.adresse?.trim()??''});
      }
    }
    return {code:String(wilaya_id).padStart(2,'0'),name:{en:wilaya_name,ar:arabicNames[wilaya_id-1]??wilaya_name},
      home:activeTowns.length ? tariff?.tarif??null : null, desk:desks.length ? tariff?.tarif_stopdesk??null : null,
      communes:[...new Set(activeTowns.map(row=>row.nom))].sort((a,b)=>a.localeCompare(b,'fr')),
      desks:desks.sort((a,b)=>a.name.localeCompare(b.name,'fr')),verified:true};
  });
}
