import { staffGate } from '@/lib/staff-server';
import { NextRequest, NextResponse } from 'next/server';
import { createWriteStream, promises as fs } from 'node:fs';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebStream } from 'node:stream/web';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { previewGate, failure } from '@/lib/preview';

export async function POST(req: NextRequest) {
  const denied = previewGate(req, true) ?? await staffGate(req);
  if (denied) return denied;
  const dir = path.join(process.cwd(), '.data', 'uploads');
  const id = crypto.randomUUID();
  const temporary = path.join(dir, id + '.part');
  try {
    let stream = req.body;
    if (req.headers.get('content-type')?.startsWith('multipart/form-data')) {
      const file = (await req.formData()).get('file');
      if (!(file instanceof File)) throw Error('Choose an image.');
      stream = file.stream();
    }
    if (!stream) throw Error('Choose an image.');
    await fs.mkdir(dir, {recursive: true});
    await pipeline(Readable.fromWeb(stream as NodeWebStream<Uint8Array>), createWriteStream(temporary, {flags:'wx', mode:0o600}));
    const header = Buffer.alloc(12);
    const handle = await fs.open(temporary, 'r');
    try { await handle.read(header, 0, header.length, 0); } finally { await handle.close(); }
    let extension: string;
    if (header.subarray(0,3).equals(Buffer.from([255,216,255]))) extension = 'jpg';
    else if (header.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) extension = 'png';
    else if (header.toString('ascii',0,4)==='RIFF' && header.toString('ascii',8,12)==='WEBP') extension = 'webp';
    else throw Error('Only JPG, PNG and WebP images are supported.');
    const name = id + '.' + extension;
    await fs.rename(temporary, path.join(dir, name));
    return NextResponse.json({url:'/api/images/' + name});
  } catch (error) {
    await fs.rm(temporary, {force:true});
    return failure(error);
  }
}
