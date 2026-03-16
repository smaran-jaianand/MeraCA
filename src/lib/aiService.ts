/**
 * AI Service - Unified interface for Ollama and Groq LLM providers
 * Handles API calls, error handling, and graceful fallback
 */

interface AIProvider {
  type: 'ollama' | 'groq';
  available: boolean;
  error?: string;
}

interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface AIGenerationOptions {
  temperature?: number;
  maxTokens?: number;
  streaming?: boolean;
}

/**
 * Get available AI providers from environment
 */
function getAvailableProviders(): AIProvider[] {
  const providers: AIProvider[] = [];

  // Check Ollama
  const ollamaUrl = process.env.OLLAMA_URL;
  if (ollamaUrl) {
    providers.push({
      type: 'ollama',
      available: true,
    });
  }

  // Check Groq
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    providers.push({
      type: 'groq',
      available: true,
    });
  }

  return providers;
}

/**
 * Call Ollama API
 */
async function callOllama(
  prompt: string,
  systemPrompt?: string,
  options: AIGenerationOptions = {}
): Promise<string> {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
  const model = 'mistral'; // Default model - can be changed to 'neural-chat', 'orca-mini', etc.

  const messages: AIMessage[] = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: prompt });

  try {
    const response = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        temperature: options.temperature ?? 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    return data.message?.content || '';
  } catch (error) {
    console.error('Ollama API error:', error);
    throw error;
  }
}

/**
 * Call Groq API
 */
async function callGroq(
  prompt: string,
  systemPrompt?: string,
  options: AIGenerationOptions = {}
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY environment variable not set');
  }

  const model = 'mixtral-8x7b-32768'; // Fast, free Groq model

  const messages: AIMessage[] = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: prompt });

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 1024,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Groq API error: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error('Groq API error:', error);
    throw error;
  }
}

/**
 * Main AI generation function - tries available providers in order
 * Falls back gracefully if all providers fail
 */
export async function generateWithAI(
  prompt: string,
  systemPrompt?: string,
  preferredProvider?: 'ollama' | 'groq',
  options: AIGenerationOptions = {}
): Promise<string | null> {
  const availableProviders = getAvailableProviders();

  if (availableProviders.length === 0) {
    console.warn('No AI providers configured. Set OLLAMA_URL or GROQ_API_KEY in environment.');
    return null;
  }

  // Sort providers - preferred first
  let providers = availableProviders;
  if (preferredProvider) {
    providers = [
      ...providers.filter(p => p.type === preferredProvider),
      ...providers.filter(p => p.type !== preferredProvider),
    ];
  }

  // Try each provider in order
  for (const provider of providers) {
    try {
      if (provider.type === 'ollama') {
        return await callOllama(prompt, systemPrompt, options);
      } else if (provider.type === 'groq') {
        return await callGroq(prompt, systemPrompt, options);
      }
    } catch (error) {
      console.warn(`${provider.type} failed:`, error);
      continue;
    }
  }

  // All providers failed
  console.error('All AI providers failed. Falling back to rule-based logic.');
  return null;
}

/**
 * Generate personalized financial insights using AI
 */
export async function generateFinancialInsights(
  financialData: string,
  analysisType: 'recommendations' | 'strategy' | 'advice'
): Promise<string | null> {
  const systemPrompts = {
    recommendations:
      'You are a financial advisor. Based on the provided financial data, generate 1-2 personalized, actionable recommendations in 1-2 sentences. Be specific and practical.',
    strategy:
      'You are a financial strategist. Based on the provided financial data, suggest a brief investment strategy. Keep it concise (2-3 sentences) and focus on the most impactful actions.',
    advice:
      'You are an experienced financial advisor. Provide helpful, practical advice based on the financial situation described. Keep your response concise (2-3 sentences) and actionable.',
  };

  return generateWithAI(financialData, systemPrompts[analysisType], 'groq', {
    temperature: 0.7,
    maxTokens: 256,
  });
}

/**
 * Generate chat response for financial questions
 */
export async function generateChatResponse(
  userQuestion: string,
  context?: string
): Promise<string | null> {
  const systemPrompt =
    'You are a friendly financial advisor assistant. Answer questions about personal finance, investments, budgeting, and wealth management. Keep responses concise and helpful. Use simple language.';

  let prompt = userQuestion;
  if (context) {
    prompt = `Context: ${context}\n\nQuestion: ${userQuestion}`;
  }

  return generateWithAI(prompt, systemPrompt, 'groq', {
    temperature: 0.8,
    maxTokens: 512,
  });
}

/**
 * Check if any AI provider is configured
 */
export function isAIAvailable(): boolean {
  return getAvailableProviders().length > 0;
}

/**
 * Get configuration status for debugging
 */
export function getAIStatus() {
  return {
    ollama: {
      configured: !!process.env.OLLAMA_URL,
      url: process.env.OLLAMA_URL || 'Not configured',
    },
    groq: {
      configured: !!process.env.GROQ_API_KEY,
      hasKey: !!process.env.GROQ_API_KEY,
    },
    available: isAIAvailable(),
  };
}
