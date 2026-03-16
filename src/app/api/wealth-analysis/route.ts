// API route for fetching wealth analysis and recommendations
import { NextResponse } from 'next/server';
import { analyzeWealth } from '@/lib/financialAnalyzer';
import { fetchFinancialProfile } from '@/lib/financialAnalyzer';

export async function GET() {
  try {
    const profile = await fetchFinancialProfile();
    const analysis = await analyzeWealth(profile);
    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Error analyzing wealth:', error);
    return NextResponse.json(
      { error: 'Failed to analyze wealth' },
      { status: 500 }
    );
  }
}