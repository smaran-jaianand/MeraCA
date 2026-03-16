import { NextRequest, NextResponse } from 'next/server';
import { planAllGoals, planGoal } from '@/lib/goalPlanner';
import { UserFinancialDataSchema } from '@/data/userDataSchema';
import { FinancialGoalSchema } from '@/data/userDataSchema';
import { z } from 'zod';

const RequestSchema = z.object({
  userData: UserFinancialDataSchema,
  goalId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = RequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: result.error.issues },
        { status: 400 }
      );
    }

    const { userData, goalId } = result.data;

    if (goalId) {
      const goal = userData.goals.find(g => g.id === goalId);
      if (!goal) {
        return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
      }
      const strategy = await planGoal(goal, userData);
      return NextResponse.json({ strategy });
    }

    const strategies = await planAllGoals(userData);
    return NextResponse.json({ strategies });
  } catch (err) {
    return NextResponse.json({ error: 'Analysis failed', detail: String(err) }, { status: 500 });
  }
}
