import 'server-only';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { NextRequest, NextResponse } from 'next/server';
import { firebaseConfig } from './firebase-config';
import { isAllowedStaff } from './staff-policy';

export async function staffGate(req: NextRequest): Promise<NextResponse | null> {
  const owners = process.env.ELL9ANT_STAFF_EMAILS ?? '';
  if (!owners.trim()) return NextResponse.json({error: 'Staff access is not configured.'}, {status: 503});
  const bearer = req.headers.get('authorization');
  if (!bearer?.startsWith('Bearer ') || bearer.length > 16000) {
    return NextResponse.json({error: 'Please sign in to the store studio.'}, {status: 401});
  }
  try {
    const app = getApps().find(app => app.name === 'ell9ant-staff') ??
      initializeApp({projectId: firebaseConfig.projectId}, 'ell9ant-staff');
    // Public Google certificates validate ID tokens without a downloaded private key.
    // Revocation checks require server credentials and are part of the production adapter.
    const identity = await getAuth(app).verifyIdToken(bearer.slice(7));
    if (!isAllowedStaff(identity, owners)) {
      return NextResponse.json({error: 'This Google account does not have staff access.'}, {status: 403});
    }
    return null;
  } catch {
    return NextResponse.json({error: 'Your sign-in could not be verified. Please sign in again.'}, {status: 401});
  }
}
