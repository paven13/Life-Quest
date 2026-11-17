import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { FocusSession } from '@/types';
import { calculateLevelFromTotalXp } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ focusSessions: [], localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const sessions = await db.collection('focus_sessions').find({}).sort({ startedAt: -1 }).limit(100).toArray();
    const cleanSessions = sessions.map(({ _id, ...rest }) => rest);
    return NextResponse.json({ focusSessions: cleanSessions, success: true });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const body: FocusSession = await req.json();

    const newSession: FocusSession = {
      id: body.id || `focus-${Date.now()}`,
      taskId: body.taskId,
      taskTitle: body.taskTitle || 'Open Focus Protocol',
      sessionType: body.sessionType || 'Pomodoro (25m)',
      durationMinutes: Number(body.durationMinutes) || 25,
      plannedMinutes: Number(body.plannedMinutes) || 25,
      status: body.status || 'Completed',
      interruptionsCount: Number(body.interruptionsCount) || 0,
      startedAt: body.startedAt || new Date().toISOString(),
      endedAt: body.endedAt || new Date().toISOString(),
      xpAwarded: Number(body.xpAwarded) || 35,
    };

    await db.collection('focus_sessions').insertOne({
      ...newSession,
      _id: newSession.id as any,
    });

    // If completed and awarded XP, update profile and write xp_transaction
    if (newSession.status === 'Completed' && newSession.xpAwarded > 0) {
      const profileCollection = db.collection('profile');
      const profile = await profileCollection.findOne({ _id: 'user_profile' as any });

      if (profile) {
        const newTotalXp = (profile.totalXp || 0) + newSession.xpAwarded;
        const calc = calculateLevelFromTotalXp(newTotalXp);

        await profileCollection.updateOne(
          { _id: 'user_profile' as any },
          {
            $set: {
              totalXp: newTotalXp,
              currentXp: calc.currentLevelXp,
              level: calc.level,
            },
          }
        );

        await db.collection('xp_transactions').insertOne({
          _id: `xptx-focus-${newSession.id}` as any,
          amount: newSession.xpAwarded,
          reason: `Completed Focus Sprint: ${newSession.taskTitle}`,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ success: true, session: newSession }, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/focus POST] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
