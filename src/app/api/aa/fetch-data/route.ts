import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/aa/sessions';
import { simulateBankData } from '@/lib/aa/simulator';
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    // Auth check — user must be signed in
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { sessionId, userId } = (await req.json()) ?? {};
    const targetUserId: string = userId ?? user.id;

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found or expired' }, { status: 404 });
    }
    if (session.status !== 'approved') {
      return NextResponse.json({ error: 'Consent not yet approved — verify OTP first' }, { status: 403 });
    }

    // Generate simulated bank data
    const { account, transactions, loan, investment } = simulateBankData(session.bank, session.phone);

    const admin = supabaseAdmin;

    // ── Upsert financial_account ──────────────────────────────────────────────
    const { data: accountRow, error: accErr } = await admin
      .from('financial_accounts')
      .upsert(
        {
          id: account.id,
          user_id: targetUserId,
          bank: account.bank,
          account_number: account.accountNumber,
          account_type: account.accountType,
          balance: account.balance,
          currency: account.currency,
          ifsc_code: account.ifscCode,
          holder_name: account.holderName,
        },
        { onConflict: 'id' },
      )
      .select()
      .single();

    if (accErr) {
      console.error('[AA] account upsert error:', accErr.message);
      return NextResponse.json({ error: 'Failed to save account', detail: accErr.message }, { status: 500 });
    }

    // ── Insert transactions ───────────────────────────────────────────────────
    const txRows = transactions.map(t => ({
      id: t.id,
      user_id: targetUserId,
      account_id: account.id,
      date: t.date,
      description: t.description,
      amount: t.amount,
      category: t.category,
      type: t.type,
    }));

    const { error: txErr } = await admin
      .from('transactions')
      .upsert(txRows, { onConflict: 'id' });

    if (txErr) {
      console.error('[AA] transactions upsert error:', txErr.message);
    }

    // ── Insert loan (if any) ──────────────────────────────────────────────────
    let loanRow = null;
    if (loan) {
      const { data, error: loanErr } = await admin
        .from('loans')
        .upsert(
          {
            id: loan.id,
            user_id: targetUserId,
            bank: loan.bank,
            loan_type: loan.loanType,
            principal: loan.principal,
            outstanding: loan.outstanding,
            emi: loan.emi,
            interest_rate: loan.interestRate,
            tenure_months: loan.tenureMonths,
            start_date: loan.startDate,
            end_date: loan.endDate,
          },
          { onConflict: 'id' },
        )
        .select()
        .single();

      if (loanErr) {
        console.error('[AA] loan upsert error:', loanErr.message);
      } else {
        loanRow = data;
      }
    }

    // ── Insert investment (if any) ────────────────────────────────────────────
    let investmentRow = null;
    if (investment) {
      const { data, error: invErr } = await admin
        .from('investments')
        .upsert(
          {
            id: investment.id,
            user_id: targetUserId,
            bank: investment.bank,
            investment_type: investment.investmentType,
            name: investment.name,
            invested_amount: investment.investedAmount,
            current_value: investment.currentValue,
            interest_rate: investment.interestRate,
            maturity_date: investment.maturityDate,
          },
          { onConflict: 'id' },
        )
        .select()
        .single();

      if (invErr) {
        console.error('[AA] investment upsert error:', invErr.message);
      } else {
        investmentRow = data;
      }
    }

    // ── Upsert bank_details (phone → bank account link) ──────────────────────
    // user.phone is the Supabase-confirmed phone number from Step 1 auth
    const userPhone: string = user.phone ?? session.phone;
    const { error: bdErr } = await admin
      .from('bank_details')
      .upsert(
        {
          user_id:            targetUserId,
          phone:              userPhone,
          bank:               account.bank,
          account_id:         account.id,
          account_number:     account.accountNumber,
          ifsc_code:          account.ifscCode,
          holder_name:        account.holderName,
          is_active:          true,
          consent_session_id: sessionId,
        },
        { onConflict: 'user_id' },   // one active link per user
      );

    if (bdErr) {
      console.error('[AA] bank_details upsert error:', bdErr.message);
    }

    const response = NextResponse.json({
      success: true,
      bank: session.bank,
      data: {
        account: accountRow,
        transactions,
        loan: loanRow,
        investment: investmentRow,
      },
    });

    // Set a long-lived cookie so middleware can detect AA connection
    response.cookies.set('aa_connected', '1', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
