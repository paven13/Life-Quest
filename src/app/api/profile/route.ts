import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ profile: null, localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const profile = await db.collection('profile').findOne({ _id: 'user_profile' as any });
    if (!profile) {
      return NextResponse.json({ profile: null, initialized: false });
    }
    const { _id, ...cleanProfile } = profile;
    return NextResponse.json({ profile: cleanProfile, success: true });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const body = await req.json();

    if (body.profile) {
      await db.collection('profile').updateOne(
        { _id: 'user_profile' as any },
        { $set: body.profile },
        { upsert: true }
      );
    }

    if (body.settings) {
      await db.collection('settings').updateOne(
        { _id: 'app_settings' as any },
        { $set: body.settings },
        { upsert: true }
      );
    }

    return NextResponse.json({ success: true, message: 'Profile/Settings updated' });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
