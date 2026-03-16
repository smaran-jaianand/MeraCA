// API route for fetching financial profile data
import { NextResponse } from 'next/server';
import { fetchFinancialProfile } from '@/lib/financialAnalyzer';

export async function GET() {
  try {
    const profile = await fetchFinancialProfile();
    return NextResponse.json(profile);
  } catch (error) {
    console.error('Error fetching financial profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch financial profile' },
      { status: 500 }
    );
  }
}