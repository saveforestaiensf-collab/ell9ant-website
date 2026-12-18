import { NextRequest, NextResponse } from 'next/server';
import { previewGate } from '@/lib/preview';
import { staffGate } from '@/lib/staff-server';
export async function GET(req: NextRequest) {
  return previewGate(req) ?? await staffGate(req) ?? NextResponse.json({ok: true});
}
