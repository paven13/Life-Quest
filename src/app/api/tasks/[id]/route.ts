import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { calculateLevelFromTotalXp } from '@/lib/storage';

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
    const tasksCollection = db.collection('tasks');
    const existingTask = await tasksCollection.findOne({ _id: id as any });

    if (!existingTask) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 });
    }

    let xpAwarded = 0;
    let coinsAwarded = 0;
    let leveledUp = false;
    let newLevel = 0;

    // Check if task is being marked Completed and rewards haven't been claimed yet
    const isNowCompleted = body.status === 'Completed' || (body.completed === true);
    const shouldAward = isNowCompleted && !existingTask.rewardClaimed;

    if (shouldAward) {
      xpAwarded = existingTask.xpReward || 50;
      coinsAwarded = existingTask.coinReward || 20;

      // Atomic update of user profile
      const profileCollection = db.collection('profile');
      const profile = await profileCollection.findOne({ _id: 'user_profile' as any });

      if (profile) {
        const currentTotalXp = profile.totalXp || 0;
        const newTotalXp = currentTotalXp + xpAwarded;
        const newCoins = (profile.coins || 0) + coinsAwarded;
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
              coins: newCoins,
            },
          }
        );

        // Record transactions idempotently using upsert to avoid duplicate key errors
        try {
          await Promise.all([
            db.collection('xp_transactions').updateOne(
              { _id: `xptx-quest-${id}` as any },
              {
                $setOnInsert: {
                  taskId: id,
                  amount: xpAwarded,
                  reason: `Completed Quest: ${existingTask.title}`,
                  timestamp: new Date().toISOString(),
                },
              },
              { upsert: true }
            ),
            db.collection('coin_transactions').updateOne(
              { _id: `tx-quest-${id}` as any },
              {
                $setOnInsert: {
                  taskId: id,
                  type: 'EARNED',
                  amount: coinsAwarded,
                  description: `Reward for ${existingTask.title}`,
                  timestamp: new Date().toISOString(),
                },
              },
              { upsert: true }
            ),
          ]);
        } catch (txErr) {
          console.warn('[API /api/tasks/[id] PATCH] Transaction log error (non-fatal):', txErr);
        }
      }
    }

    // Prepare update fields
    const updateDoc: any = {};
    if (body.status !== undefined) updateDoc.status = body.status;
    if (body.subtasks !== undefined) updateDoc.subtasks = body.subtasks;
    if (body.title !== undefined) updateDoc.title = body.title;
    if (body.description !== undefined) updateDoc.description = body.description;
    if (body.category !== undefined) updateDoc.category = body.category;
    if (body.priority !== undefined) updateDoc.priority = body.priority;
    if (body.deadline !== undefined) updateDoc.deadline = body.deadline;
    if (body.estimatedMinutes !== undefined) updateDoc.estimatedMinutes = Number(body.estimatedMinutes);
    if (body.startedAt !== undefined) updateDoc.startedAt = body.startedAt;
    if (body.scheduledStartAt !== undefined) updateDoc.scheduledStartAt = body.scheduledStartAt;
    if (body.completedAt !== undefined) updateDoc.completedAt = body.completedAt;
    if (body.rewardClaimed !== undefined) updateDoc.rewardClaimed = body.rewardClaimed;
    if (body.notificationSent !== undefined) updateDoc.notificationSent = Boolean(body.notificationSent);
    if (body.isPaused !== undefined) updateDoc.isPaused = Boolean(body.isPaused);
    if (body.pausedRemainingSeconds !== undefined) updateDoc.pausedRemainingSeconds = body.pausedRemainingSeconds;
    if (body.timeExtensionsCount !== undefined) updateDoc.timeExtensionsCount = Number(body.timeExtensionsCount);
    if (body.totalExtendedMinutes !== undefined) updateDoc.totalExtendedMinutes = Number(body.totalExtendedMinutes);

    // Support dedicated extension request (e.g. +15m, +30m)
    if (typeof body.extendMinutes === 'number' && body.extendMinutes > 0) {
      const currentDeadlineMs = new Date(existingTask.deadline || Date.now()).getTime();
      const baseMs = Math.max(currentDeadlineMs, Date.now());
      const extendedDeadline = new Date(baseMs + body.extendMinutes * 60 * 1000).toISOString();
      updateDoc.deadline = extendedDeadline;
      updateDoc.estimatedMinutes = (Number(existingTask.estimatedMinutes) || 30) + body.extendMinutes;
      updateDoc.totalExtendedMinutes = (Number(existingTask.totalExtendedMinutes) || 0) + body.extendMinutes;
      updateDoc.timeExtensionsCount = (Number(existingTask.timeExtensionsCount) || 0) + 1;
      updateDoc.notificationSent = false; // Reset notification trigger for new deadline
      if (existingTask.status === 'Overdue') {
        updateDoc.status = 'In Progress';
      }
    }

    if (isNowCompleted) {
      if (!updateDoc.completedAt && !existingTask.completedAt) {
        updateDoc.completedAt = new Date().toISOString();
      }
    } else if (body.status && body.status !== 'Completed') {
      updateDoc.completedAt = null;
    }

    if (shouldAward) {
      updateDoc.rewardClaimed = true;
    }

    await tasksCollection.updateOne(
      { _id: id as any },
      { $set: updateDoc }
    );

    const updatedTask = await tasksCollection.findOne({ _id: id as any });
    const { _id, ...cleanTask } = updatedTask!;

    return NextResponse.json({
      success: true,
      task: cleanTask,
      rewards: {
        xpAwarded,
        coinsAwarded,
        leveledUp,
        newLevel,
      },
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/tasks/[id] PATCH] Error:', errorMsg);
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
    const result = await db.collection('tasks').deleteOne({ _id: id as any });
    return NextResponse.json({ success: true, deletedCount: result.deletedCount });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
