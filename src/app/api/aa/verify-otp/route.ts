import { NextRequest, NextResponse } from 'next/server';
import { getSession, approveSession } from '@/lib/aa/sessions';

const VALID_OTP = '123456';

export async function POST(req: NextRequest) {
  try {
    const { sessionId, otp } = (await req.json()) ?? {};

    if (!sessionId || !otp) {
      return NextResponse.json({ error: 'sessionId and otp are required' }, { status: 400 });
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found or expired' }, { status: 404 });
    }

    if (session.status === 'approved') {
      return NextResponse.json({ success: true, message: 'Consent already approved', bank: session.bank });
    }

    if (String(otp) !== VALID_OTP) {
      return NextResponse.json({ error: 'Invalid OTP' }, { status: 401 });
    }

    approveSession(sessionId);

    return NextResponse.json({
      success: true,
      message: 'Consent approved',
      bank: session.bank,
      sessionId,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
