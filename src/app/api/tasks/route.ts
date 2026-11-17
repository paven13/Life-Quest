import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { Task } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ tasks: [], localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const tasks = await db.collection('tasks').find({}).sort({ createdAt: -1 }).toArray();
    const cleanTasks = tasks.map(({ _id, ...rest }) => rest);
    return NextResponse.json({ tasks: cleanTasks, success: true });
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
    const body: Task = await req.json();

    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: 'Task title is required' }, { status: 400 });
    }

    const estimatedMinutes = Math.max(1, Math.min(1440, Number(body.estimatedMinutes) || 30));
    const nowIso = new Date().toISOString();
    const scheduledStartAt = body.scheduledStartAt ? new Date(body.scheduledStartAt).toISOString() : undefined;
    const startedAt = body.startedAt || (!scheduledStartAt ? nowIso : undefined);

    // Compute or validate deadline
    let deadlineIso = body.deadline;
    if (!deadlineIso) {
      const baseTimeMs = scheduledStartAt ? new Date(scheduledStartAt).getTime() : (startedAt ? new Date(startedAt).getTime() : Date.now());
      deadlineIso = new Date(baseTimeMs + estimatedMinutes * 60 * 1000).toISOString();
    } else {
      deadlineIso = new Date(deadlineIso).toISOString();
    }

    const newTask: Task = {
      id: body.id || `task-${Date.now()}`,
      title: body.title.trim(),
      description: body.description?.trim() || '',
      category: body.category || 'Personal',
      deadline: deadlineIso,
      priority: body.priority || 'Medium',
      estimatedMinutes,
      subtasks: Array.isArray(body.subtasks) ? body.subtasks : [],
      reminderMinutesBefore: Number(body.reminderMinutesBefore) || 15,
      status: body.status || (scheduledStartAt && new Date(scheduledStartAt).getTime() > Date.now() ? 'Upcoming' : 'In Progress'),
      rewardClaimed: false,
      xpReward: Math.max(10, Math.min(200, Number(body.xpReward) || 50)),
      coinReward: Math.max(5, Math.min(100, Number(body.coinReward) || 20)),
      createdAt: body.createdAt || nowIso,
      startedAt,
      scheduledStartAt,
      notificationSent: false,
      timeExtensionsCount: 0,
      totalExtendedMinutes: 0,
      isPaused: false,
      pausedRemainingSeconds: undefined,
    };

    await db.collection('tasks').insertOne({
      ...newTask,
      _id: newTask.id as any,
    });

    return NextResponse.json({ success: true, task: newTask }, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/tasks POST] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
