'use client';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, browserSessionPersistence, setPersistence } from 'firebase/auth';
import { firebaseConfig } from './firebase-config';

export function staffAuth() {
  const app = getApps().find(app => app.name === 'ell9ant-staff') ?? initializeApp(firebaseConfig, 'ell9ant-staff');
  return getAuth(app);
}
export async function prepareStaffAuth() {
  const auth = staffAuth();
  await setPersistence(auth, browserSessionPersistence);
  return auth;
}
export async function staffFetch(path: string, init: RequestInit = {}) {
  // Prevent accidentally forwarding a bearer token outside our admin API routes.
  if (!/^\/api\/(admin(?:\?|$)|upload$|staff$)/.test(path)) throw new Error('Unsupported staff endpoint.');
  const user = staffAuth().currentUser;
  if (!user) throw new Error('Please sign in to the store studio.');
  const headers = new Headers(init.headers);
  headers.set('Authorization', 'Bearer ' + await user.getIdToken());
  return fetch(path, {...init, headers, cache: 'no-store', redirect: 'error'});
}
