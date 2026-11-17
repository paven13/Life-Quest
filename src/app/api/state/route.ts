import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { AppState, getInitialDefaultState } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false, state: null });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { configured: true, connected: false, error: 'Database unavailable' },
      { status: 503 }
    );
  }

  try {
    const [
      profileDoc,
      tasksDocs,
      habitsDocs,
      workoutsDocs,
      focusDocs,
      shopDocs,
      coinTxDocs,
      xpTxDocs,
      settingsDoc,
      urgesDocs,
    ] = await Promise.all([
      db.collection('profile').findOne({ _id: 'user_profile' as any }),
      db.collection('tasks').find({}).sort({ createdAt: -1 }).toArray(),
      db.collection('habits').find({}).toArray(),
      db.collection('workouts').find({}).toArray(),
      db.collection('focus_sessions').find({}).toArray(),
      db.collection('shop_items').find({}).toArray(),
      db.collection('coin_transactions').find({}).sort({ timestamp: -1 }).limit(50).toArray(),
      db.collection('xp_transactions').find({}).sort({ timestamp: -1 }).limit(50).toArray(),
      db.collection('settings').findOne({ _id: 'app_settings' as any }),
      db.collection('urges').find({}).sort({ timestamp: -1 }).limit(50).toArray(),
    ]);

    if (!profileDoc) {
      // First-time DB initialization indicator
      return NextResponse.json({ configured: true, connected: true, initialized: false, state: null });
    }

    // Clean MongoDB _id out from mapped objects
    const cleanDoc = (doc: any) => {
      if (!doc) return doc;
      const { _id, ...rest } = doc;
      if (!rest.id && _id) {
        rest.id = String(_id);
      }
      return rest;
    };

    const initialDefaults = getInitialDefaultState();

    const state: AppState = {
      profile: cleanDoc(profileDoc),
      tasks: tasksDocs.map(cleanDoc),
      habits: habitsDocs.map(cleanDoc),
      schedule: [],
      workouts: workoutsDocs.length > 0 ? workoutsDocs.map(cleanDoc) : initialDefaults.workouts,
      focusSessions: focusDocs.map(cleanDoc),
      shopItems: shopDocs.length > 0 ? shopDocs.map(cleanDoc) : initialDefaults.shopItems,
      coinTransactions: coinTxDocs.map(cleanDoc),
      xpTransactions: xpTxDocs.map(cleanDoc),
      weeklyReviews: [],
      settings: settingsDoc ? cleanDoc(settingsDoc) : {
        wakeUpTime: '07:15',
        bedTime: '23:30',
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
        instagramBudgetMinutes: 30,
        soundEffectsEnabled: true,
        enableInAppReminders: true,
        cloudSyncEnabled: true,
      },
      instagramUsageTodayMinutes: 0,
      urges: urgesDocs.map(cleanDoc),
    };

    return NextResponse.json({
      configured: true,
      connected: true,
      initialized: true,
      state,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/state GET] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ error: 'MongoDB not configured in .env.local' }, { status: 400 });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database connection unavailable' }, { status: 503 });
  }

  try {
    const payload: Partial<AppState> = await req.json();

    const ops: Promise<any>[] = [];

    if (payload.profile) {
      ops.push(
        db.collection('profile').updateOne(
          { _id: 'user_profile' as any },
          { $set: payload.profile },
          { upsert: true }
        )
      );
    }

    if (payload.settings) {
      ops.push(
        db.collection('settings').updateOne(
          { _id: 'app_settings' as any },
          { $set: payload.settings },
          { upsert: true }
        )
      );
    }

    // Upsert tasks
    if (Array.isArray(payload.tasks)) {
      if (payload.tasks.length === 0) {
        ops.push(db.collection('tasks').deleteMany({}));
      } else {
        ops.push(
          db.collection('tasks').deleteMany({}),
          db.collection('tasks').insertMany(payload.tasks.map((t) => ({ ...t, _id: t.id as any })))
        );
      }
    }

    // Upsert habits
    if (Array.isArray(payload.habits)) {
      if (payload.habits.length === 0) {
        ops.push(db.collection('habits').deleteMany({}));
      } else {
        ops.push(
          db.collection('habits').deleteMany({}),
          db.collection('habits').insertMany(payload.habits.map((h) => ({ ...h, _id: h.id as any })))
        );
      }
    }

    // Upsert shop items
    if (Array.isArray(payload.shopItems) && payload.shopItems.length > 0) {
      ops.push(
        db.collection('shop_items').deleteMany({}),
        db.collection('shop_items').insertMany(payload.shopItems.map((s) => ({ ...s, _id: s.id as any })))
      );
    }

    await Promise.all(ops);

    return NextResponse.json({ success: true, message: 'State synchronized with MongoDB' });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/state POST] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
