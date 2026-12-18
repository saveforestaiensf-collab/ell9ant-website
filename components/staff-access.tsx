'use client';
import {BrandLogo} from './brand-logo';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { GoogleAuthProvider, onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth';
import { LockKeyhole, ArrowLeft, Globe, LogOut } from 'lucide-react';
import { prepareStaffAuth, staffAuth, staffFetch } from '@/lib/staff-client';
import { useShop } from './provider';

export function StaffAccess({children}: {children: ReactNode}) {
  const {t, locale, toggleLocale} = useShop();
  const [state, setState] = useState<'loading'|'signed-out'|'allowed'|'denied'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void prepareStaffAuth().then(auth => {
      if (!active) return;
      unsubscribe = onIdTokenChanged(auth, async user => {
        if (!active) return;
        setState('loading');
        if (!user) { setState('signed-out'); return; }
        try {
          const response = await staffFetch('/api/staff');
          if (active && auth.currentUser?.uid === user.uid) {
            setState(response.ok ? 'allowed' : 'denied');
            if (!response.ok) setError(t('This account could not access the studio. Try the store owner’s Google account.','تعذر دخول لوحة الإدارة بهذا الحساب. استخدم حساب Google الخاص بمالك المتجر.'));
          }
        } catch {
          if (active && auth.currentUser?.uid === user.uid) { setState('denied'); setError(t('Could not verify access. Please try again.','تعذر التحقق من الدخول. حاول مرة أخرى.')); }
        }
      });
    }).catch(() => { if (active) { setState('signed-out'); setError('Firebase sign-in could not start. Reload and try again.'); } });
    return () => {active = false; unsubscribe();};
  }, []);
  async function login() {
    setBusy(true); setError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({prompt: 'select_account'});
      await signInWithPopup(staffAuth(), provider);
    } catch (e) {
      const code = (e as {code?: string}).code;
      setError(code === 'auth/unauthorized-domain' ? t('This domain is not yet enabled for staff sign-in. Please finish the Firebase domain setup.','لم يُفعّل هذا النطاق لتسجيل الدخول بعد. يرجى إكمال إعداد نطاق Firebase.') :
        code === 'auth/popup-blocked' ? t('Allow the Google sign-in popup, then try again.','اسمح بنافذة تسجيل الدخول إلى Google ثم حاول مرة أخرى.') :
        t('Sign-in was not completed. Please try again.','لم يكتمل تسجيل الدخول. حاول مرة أخرى.'));
    } finally { setBusy(false); }
  }
  if (state === 'allowed') return <>{children}</>;
  return <main className="staff-login"><div className="staff-login-top"><Link href="/" className="wordmark"><BrandLogo/></Link><button className="language" lang={locale==='en'?'ar':'en'} onClick={toggleLocale}><Globe size={16}/>{locale==='en'?'العربية':'English'}</button></div><section className="staff-login-card"><div className="success-icon"><LockKeyhole size={28}/></div><span className="eyebrow">{t('STORE STUDIO','إدارة المتجر')}</span><h1>{t('Your store starts here.','متجرك يبدأ من هنا.')}</h1><p>{t('Sign in with the store owner’s Google account to manage products and orders.','سجّل الدخول بحساب Google الخاص بمالك المتجر لإدارة المنتجات والطلبات.')}</p>{error&&<p className="error" role="alert">{error}</p>}{state==='loading'?<p role="status">{t('Checking your session…','جارٍ التحقق من جلستك…')}</p>:<button className="button dark wide" disabled={busy} onClick={() => void login()}>{busy?t('Opening Google…','جارٍ فتح Google…'):t('Continue with Google','المتابعة باستخدام Google')}</button>}{state==='denied'&&<button className="text-link" onClick={() => void signOut(staffAuth())}>{t('Sign out of this account','تسجيل الخروج من هذا الحساب')}</button>}<Link className="back-link" href="/"><ArrowLeft size={15}/>{t('Back to the store','العودة إلى المتجر')}</Link></section></main>;
}

export function StaffSignOut() {
  const {t} = useShop();
  return <button className="studio-signout" onClick={() => void signOut(staffAuth())}>
    <LogOut size={16}/>{t('Sign out','تسجيل الخروج')}
  </button>;
}
