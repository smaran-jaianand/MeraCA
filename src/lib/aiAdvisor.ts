/**
 * AI Advisor - Financial chatbot powered by Ollama or Groq
 * Provides personalized financial guidance through conversational AI
 */

import { generateChatResponse } from '@/lib/aiService';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  context?: {
    totalAssets?: number;
    monthlyIncome?: number;
    goals?: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Process user question and generate AI response
 * @param question User's financial question
 * @param context Optional financial context (assets, income, goals, etc.)
 * @returns AI-generated response or fallback message
 */
export async function askAdvisor(
  question: string,
  context?: ChatSession['context']
): Promise<string> {
  // Build context string for the AI
  let contextStr = '';
  if (context) {
    if (context.totalAssets) {
      contextStr += `Total Assets: ₹${context.totalAssets.toLocaleString()}. `;
    }
    if (context.monthlyIncome) {
      contextStr += `Monthly Income: ₹${context.monthlyIncome.toLocaleString()}. `;
    }
    if (context.goals && context.goals.length > 0) {
      contextStr += `Goals: ${context.goals.join(', ')}. `;
    }
  }

  // Get response from AI
  const response = await generateChatResponse(question, contextStr || undefined);

  // Fallback to rule-based response if AI unavailable
  if (!response) {
    return getFallbackResponse(question);
  }

  return response;
}

/**
 * Generate fallback response when AI is unavailable
 * Rules-based financial guidance
 */
function getFallbackResponse(question: string): string {
  const lowerQuestion = question.toLowerCase();

  // Investment guidance
  if (lowerQuestion.includes('invest') || lowerQuestion.includes('stock')) {
    return 'For investment decisions, consider your risk tolerance and time horizon. Short-term goals (< 3 years) are better suited for debt instruments, while long-term goals can include equity exposure. Diversification and regular monitoring are key to successful investing.';
  }

  // Savings advice
  if (lowerQuestion.includes('save') || lowerQuestion.includes('budget')) {
    return 'A good approach is the 50/30/20 rule: spend 50% on needs, 30% on wants, and save 20% of your income. Track your expenses regularly and adjust spending patterns to meet your savings targets.';
  }

  // Debt management
  if (lowerQuestion.includes('debt') || lowerQuestion.includes('credit')) {
    return 'Pay off high-interest debt (like credit cards) first as they have the highest cost. Consider the avalanche method (highest interest first) or snowball method (smallest balance first) based on your preference.';
  }

  // Emergency fund
  if (lowerQuestion.includes('emergency') || lowerQuestion.includes('fund')) {
    return 'Maintain an emergency fund covering 3-6 months of living expenses in a liquid, accessible account. This provides a safety net for unexpected expenses and prevents the need to take on debt.';
  }

  // Retirement planning
  if (lowerQuestion.includes('retire') || lowerQuestion.includes('retirement')) {
    return 'Start retirement planning early. Utilize tax-advantaged accounts like PPF and NPS. Invest in a diversified portfolio and gradually shift to conservative investments as you approach retirement.';
  }

  // Goal planning
  if (lowerQuestion.includes('goal') || lowerQuestion.includes('target')) {
    return 'Set SMART goals: Specific, Measurable, Achievable, Relevant, and Time-bound. Break down large goals into smaller milestones and create an investment plan with regular SIPs to achieve them systematically.';
  }

  // Default response
  return 'I can help with questions about investing, budgeting, saving, debt management, and financial planning. Feel free to ask specific questions about your financial situation, and I\'ll provide personalized guidance.';
}

/**
 * Create a new chat session
 */
export function createChatSession(context?: ChatSession['context']): ChatSession {
  return {
    id: `session_${Date.now()}`,
    messages: [],
    context,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Add message to chat session
 */
export function addMessageToSession(
  session: ChatSession,
  role: 'user' | 'assistant',
  content: string
): ChatMessage {
  const message: ChatMessage = {
    id: `msg_${Date.now()}`,
    role,
    content,
    timestamp: new Date(),
  };

  session.messages.push(message);
  session.updatedAt = new Date();

  return message;
}

/**
 * Get conversation history as a formatted string
 * Useful for maintaining context in multi-turn conversations
 */
export function getConversationHistory(session: ChatSession): string {
  return session.messages
    .map(msg => `${msg.role === 'user' ? 'User' : 'Advisor'}: ${msg.content}`)
    .join('\n\n');
}

/**
 * Clear old messages from session (keep last N messages for context)
 */
export function trimSessionHistory(session: ChatSession, keepLastN: number = 10): void {
  if (session.messages.length > keepLastN) {
    session.messages = session.messages.slice(-keepLastN);
  }
}
