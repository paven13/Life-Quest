import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';
import { Habit } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ habits: [], localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const habits = await db.collection('habits').find({}).toArray();
    const cleanHabits = habits.map(({ _id, ...rest }) => rest);
    return NextResponse.json({ habits: cleanHabits, success: true });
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
    const body: Partial<Habit> = await req.json();

    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: 'Habit title is required' }, { status: 400 });
    }

    const newHabit: Habit = {
      id: body.id || `habit-${Date.now()}`,
      title: body.title.trim(),
      category: body.category || 'Personal',
      targetFrequencyDays: Array.isArray(body.targetFrequencyDays) ? body.targetFrequencyDays : [0, 1, 2, 3, 4, 5, 6],
      currentStreak: 0,
      bestStreak: 0,
      completionHistory: {},
      reminderTime: body.reminderTime || '20:00',
      xpPerCheck: Number(body.xpPerCheck) || 20,
    };

    await db.collection('habits').insertOne({
      ...newHabit,
      _id: newHabit.id as any,
    });

    return NextResponse.json({ success: true, habit: newHabit }, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/habits POST] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
