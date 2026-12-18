'use client';
import {useEffect,useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {staffFetch} from '@/lib/staff-client';
import type {ExcelDashboardData} from '@/lib/excel-dashboard';
import {money,useShop} from './provider';
import './excel-dashboard.css';

export function ExcelDashboard(){
  const {t,locale}=useShop();
  const [data,setData]=useState<ExcelDashboardData|null>(null);
  const [revision,setRevision]=useState(0);
  const [failed,setFailed]=useState(false);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true;
    async function read(){
      setLoading(true);setFailed(false);
      try {
        const response=await staffFetch('/api/admin?view=excel',{cache:'no-store'});
        if(!response.ok)throw new Error();
        const next=await response.json();
        if(active)setData(next);
      } catch {if(active)setFailed(true);}
      finally {if(active)setLoading(false);}
    }
    void read();
    return ()=>{active=false;};
  },[revision]);
  const lang=locale==='ar'?'ar-DZ':'en-GB';
  const pending=t('Pending','قيد الانتظار');
  const approved=t('Approved COD','قيمة الطلبات المعتمدة');
  const profit=t('Order profit','ربح الطلبات');
  const max=data?Math.max(1,...data.months.flatMap(m=>[Math.abs(m.profit),Math.abs(m.approved)])):1;
  return <section className="finance-view" aria-busy={loading}>
    <div className="finance-tools"><span>{data?t('Workbook saved','آخر حفظ للمصنف')+' · '+new Date(data.savedAt).toLocaleString(lang):t('ELL9ANT Studio workbook','مصنف ELL9ANT Studio')}</span>
    <button disabled={loading} className="button outline" onClick={()=>setRevision(n=>n+1)}><RefreshCw size={15}/>{t('Refresh','تحديث')}</button></div>
    {failed&&<p role="alert" className="notice">{t('Could not read the saved workbook. Check the OneDrive file and refresh.','تعذّرت قراءة المصنف المحفوظ. تحقّق من ملف OneDrive ثم حدّث العرض.')}</p>}
    {loading&&!data&&<p role="status">{t('Opening dashboard…','جارٍ فتح لوحة البيانات…')}</p>}
    {data&&<>
      <div className="finance-kpis">{[
        [t('Live orders','الطلبات الفعلية'),data.orders.toLocaleString(lang)],
        [approved,money(data.approved,locale)],
        [t('Settled cash','المبالغ المحصّلة'),money(data.cash,locale)],
        [profit,data.profit===null?pending:money(data.profit,locale)],
        [t('Profit margin','هامش الربح'),data.margin===null?pending:new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:1}).format(data.margin)],
        ...(data.inventory?[[t('Purchases','المشتريات'),money(data.inventory.purchases,locale)],[t('Available stock at cost','قيمة المخزون بالتكلفة'),money(data.inventory.available,locale)],[t('Settled order costs','تكاليف الطلبات المحصّلة'),money(data.inventory.settledCosts,locale)]]:[])
      ].map(([label,amount])=><div key={label}><span>{label}</span><strong>{amount}</strong></div>)}</div>
      <section className="panel"><div className="panel-heading"><h2>{t('Last 12 months','آخر 12 شهرًا')}</h2></div>
      <table className="finance-months"><thead><tr><th>{t('Month','الشهر')}</th><th>{approved}</th><th>{profit}</th></tr></thead><tbody>{data.months.slice().reverse().map(m=><tr key={m.date}><th scope="row">{new Date(m.date).toLocaleDateString(lang,{month:'short',year:'numeric',timeZone:'UTC'})}</th>{[m.approved,m.profit].map((v,i)=><td key={i}>{money(v,locale)}<i aria-hidden="true" className={v<0?'loss':''} style={{width:(Math.abs(v)/max*100)+'%'}}/></td>)}</tr>)}</tbody></table></section>
    </>}
  </section>;
}
