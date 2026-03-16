import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '@/lib/aa/sessions';

const SUPPORTED_BANKS = ['HDFC', 'ICICI', 'SBI', 'Axis'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { bank, phone } = body ?? {};

    if (!bank || !SUPPORTED_BANKS.includes(bank)) {
      return NextResponse.json(
        { error: `bank must be one of: ${SUPPORTED_BANKS.join(', ')}` },
        { status: 400 },
      );
    }

    if (!phone || !/^\+?[0-9]{10,13}$/.test(String(phone).replace(/\s/g, ''))) {
      return NextResponse.json({ error: 'Valid phone number is required' }, { status: 400 });
    }

    const session = createSession(bank, String(phone));

    console.log(`[AA] Session created — id:${session.id}  bank:${bank}  phone:${phone}  OTP:123456`);

    return NextResponse.json({
      sessionId: session.id,
      bank,
      message: `Consent initiated for ${bank}. OTP sent to ${phone}.`,
      ...(process.env.NODE_ENV !== 'production' && { devOtp: '123456' }),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
