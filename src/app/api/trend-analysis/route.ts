import { NextRequest, NextResponse } from 'next/server';
import { analyzeTrends } from '@/lib/goalPlanner';
import { UserFinancialDataSchema } from '@/data/userDataSchema';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = UserFinancialDataSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: result.error.issues },
        { status: 400 }
      );
    }

    const trends = analyzeTrends(result.data);
    return NextResponse.json({ trends });
  } catch (err) {
    return NextResponse.json({ error: 'Trend analysis failed', detail: String(err) }, { status: 500 });
  }
}
