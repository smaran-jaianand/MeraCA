import { NextRequest, NextResponse } from 'next/server';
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

    // Return validated and processed data
    return NextResponse.json({ success: true, data: result.data });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
