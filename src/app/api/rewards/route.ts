import { NextResponse } from 'next/server';
import { getDb, isDbConfigured } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ localOnly: true });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const { itemId } = await req.json();
    if (!itemId) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 });
    }

    const shopCollection = db.collection('shop_items');
    const profileCollection = db.collection('profile');

    const item = await shopCollection.findOne({ _id: itemId as any });
    if (!item) {
      return NextResponse.json({ error: 'Shop item not found' }, { status: 404 });
    }

    const profile = await profileCollection.findOne({ _id: 'user_profile' as any });
    const currentCoins = profile?.coins || 0;

    if (currentCoins < item.costCoins) {
      return NextResponse.json(
        { error: `Insufficient coins. You have ${currentCoins} G but need ${item.costCoins} G.` },
        { status: 400 }
      );
    }

    const newCoins = currentCoins - item.costCoins;

    // Deduct coins atomically
    await profileCollection.updateOne(
      { _id: 'user_profile' as any },
      { $set: { coins: newCoins } }
    );

    // Increment times redeemed
    await shopCollection.updateOne(
      { _id: itemId as any },
      { $inc: { timesRedeemed: 1 } }
    );

    // Record coin transaction
    const newTx = {
      _id: `tx-reward-${Date.now()}` as any,
      id: `tx-reward-${Date.now()}`,
      type: 'SPENT',
      amount: item.costCoins,
      description: `Unlocked: ${item.title}`,
      timestamp: new Date().toISOString(),
    };
    await db.collection('coin_transactions').insertOne(newTx);

    return NextResponse.json({
      success: true,
      remainingCoins: newCoins,
      transaction: { ...newTx, _id: undefined },
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[API /api/rewards POST] Error:', errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
