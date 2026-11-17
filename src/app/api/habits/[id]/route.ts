import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { calculateLevelFromTotalXp, getTodayDateString } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isDbConfigured()) {
    return NextResponse.json({ localOnly: true });
  }

  const { id } = await params;
  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const dateStr = body.dateStr || getTodayDateString();

    const habitsCollection = db.collection('habits');
    const habit = await habitsCollection.findOne({ _id: id as any });

    if (!habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    const currentHistory = habit.completionHistory || {};
    const currentlyDone = !!currentHistory[dateStr];
    const willBeDone = !currentlyDone;

    const newHistory = {
      ...currentHistory,
      [dateStr]: willBeDone,
    };

    // Calculate streak
    let currentStreak = habit.currentStreak || 0;
    if (willBeDone) {
      currentStreak += 1;
    } else {
      currentStreak = Math.max(0, currentStreak - 1);
    }
    const bestStreak = Math.max(habit.bestStreak || 0, currentStreak);

    // Update habit document
    await habitsCollection.updateOne(
      { _id: id as any },
      {
        $set: {
          completionHistory: newHistory,
          currentStreak,
          bestStreak,
        },
      }
    );

    let xpAwarded = 0;
    let leveledUp = false;
    let newLevel = 0;

    // If marked done, atomically award XP to user profile
    if (willBeDone) {
      xpAwarded = habit.xpPerCheck || 20;
      const profileCollection = db.collection('profile');
      const profile = await profileCollection.findOne({ _id: 'user_profile' as any });

      if (profile) {
        const newTotalXp = (profile.totalXp || 0) + xpAwarded;
        const prevLevel = profile.level || 0;
        const calc = calculateLevelFromTotalXp(newTotalXp);

        if (calc.level > prevLevel) {
          leveledUp = true;
          newLevel = calc.level;
        }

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

        // Record XP transaction idempotently
        try {
          await db.collection('xp_transactions').updateOne(
            { _id: `xptx-habit-${id}-${dateStr}` as any },
            {
              $setOnInsert: {
                habitId: id,
                amount: xpAwarded,
                reason: `Maintained Habit Streak: ${habit.title}`,
                timestamp: new Date().toISOString(),
              },
            },
            { upsert: true }
          );
        } catch (txErr) {
          console.warn('[API /api/habits/[id] PATCH] Habit transaction log error:', txErr);
        }
      }
    }

    const updatedHabit = await habitsCollection.findOne({ _id: id as any });
    const { _id, ...cleanHabit } = updatedHabit!;

    return NextResponse.json({
      success: true,
      habit: cleanHabit,
      rewards: {
        xpAwarded,
        leveledUp,
        newLevel,
      },
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/habits/[id] PATCH] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isDbConfigured()) {
    return NextResponse.json({ localOnly: true });
  }

  const { id } = await params;
  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const result = await db.collection('habits').deleteOne({ _id: id as any });
    return NextResponse.json({ success: true, deletedCount: result.deletedCount });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
