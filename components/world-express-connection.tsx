'use client';
import {useEffect, useState} from 'react';
import {staffFetch} from '@/lib/staff-client';
import {useShop} from './provider';

type State = 'checking' | 'missing' | 'connected' | 'rejected' | 'unavailable';

export function WorldExpressConnection() {
  const {t} = useShop();
  const [state, setState] = useState<State>('checking');
  const [token, setToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const response = await staffFetch('/api/admin?connection=world-express');
        const result = await response.json();
        if (active) setState(response.ok ? result.state : 'unavailable');
      } catch {
        if (active) setState('unavailable');
      }
    }
    void check();
    return () => { active = false; };
  }, [refresh]);
  async function connect(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setAttempt('');
    try {
      const response = await staffFetch('/api/admin', {method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'connect-world-express', token:token.trim()})});
      const result = await response.json();
      if (response.ok && result.state === 'connected') {
        setState('connected');
        setToken('');
      } else {
        setAttempt(result.state === 'rejected' ? 'rejected' : 'failed');
      }
    } catch { setAttempt('failed'); }
    finally { setSaving(false); }
  }
  const labels: Record<State,string> = {
    checking:t('Checking connection…','جارٍ التحقق من الاتصال…'),
    missing:t('API token required','أدخل رمز API للربط'),
    connected:t('API token verified','تم التحقق من رمز API'),
    rejected:t('Saved token rejected','رُفض الرمز المحفوظ'),
    unavailable:t('Unable to verify connection','تعذّر التحقق من الاتصال')
  };
  return <div className="carrier-connection">
    <span role="status">{labels[state]}</span>
    <a className="text-link" href="https://world-express.ecotrack.dz/livraison/non/encaisse" target="_blank" rel="noreferrer">{t('Open World Express','فتح حساب World Express')} ↗</a>
    <form onSubmit={connect}>
      <label htmlFor="world-express-token">{t('World Express API token','رمز API من World Express')}</label>
      <input id="world-express-token" type="password" dir="ltr" autoComplete="off" spellCheck={false} required maxLength={4096} value={token} onChange={event=>setToken(event.target.value)} />
      <button className="button dark" disabled={saving || state==='checking' || !token.trim()}>{saving?t('Verifying…','جارٍ التحقق…'):t('Verify and save','تحقق واحفظ')}</button>
    </form>
    {attempt && <span role="alert">{attempt==='rejected'?t('World Express rejected this token. Check the API token in your merchant account.','رفضت شركة التوصيل الرمز. تحقّق من رمز API في حسابك.'):t('Could not verify and save. Try again.','تعذّر التحقق والحفظ. حاول مجدداً.')}</span>}
    {state!=='checking' && state!=='missing' && <button className="text-link" disabled={saving} onClick={()=>{setState('checking');setRefresh(refresh+1)}}>{t('Check saved connection','فحص الاتصال المحفوظ')}</button>}
  </div>;
}
