import { NextResponse } from 'next/server';
import { checkDbConnection, isDbConfigured } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET() {
  const isConfigured = isDbConfigured();
  if (!isConfigured) {
    return NextResponse.json({
      connected: false,
      configured: false,
      message: 'MONGODB_URI is not set in .env.local. Operating in local storage mode.',
    });
  }

  const result = await checkDbConnection();
  return NextResponse.json({
    connected: result.connected,
    configured: true,
    message: result.message,
    dbName: result.dbName,
  });
}
