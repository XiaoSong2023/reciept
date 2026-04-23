export interface ClaudeModel {
  id: string;
  name: string;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  provider: string;
}

export const CLAUDE_MODELS: ClaudeModel[] = [
  // --- CLAUDE SERIES (User Requested versions) ---
  { id: 'claude-4-6-sonnet', name: 'Claude 4.6 Sonnet', inputPricePerMillion: 3.0, outputPricePerMillion: 15.0, provider: 'Anthropic' },
  { id: 'claude-4-6-opus', name: 'Claude 4.6 Opus', inputPricePerMillion: 15.0, outputPricePerMillion: 75.0, provider: 'Anthropic' },
  { id: 'claude-4-7-opus', name: 'Claude 4.7 Opus', inputPricePerMillion: 15.0, outputPricePerMillion: 75.0, provider: 'Anthropic' },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', inputPricePerMillion: 3.0, outputPricePerMillion: 15.0, provider: 'Anthropic' },
  
  // --- GPT SERIES ---
  { id: 'gpt-4o', name: 'GPT-4o (Omni)', inputPricePerMillion: 5.0, outputPricePerMillion: 15.0, provider: 'OpenAI' },
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', inputPricePerMillion: 10.0, outputPricePerMillion: 30.0, provider: 'OpenAI' },
  { id: 'gpt-3-5-turbo', name: 'GPT-3.5 Turbo', inputPricePerMillion: 0.50, outputPricePerMillion: 1.50, provider: 'OpenAI' },
  
  // --- GEMINI SERIES ---
  { id: 'gemini-1-5-pro', name: 'Gemini 1.5 Pro', inputPricePerMillion: 3.50, outputPricePerMillion: 10.50, provider: 'Google AI' },
  { id: 'gemini-1-5-flash', name: 'Gemini 1.5 Flash', inputPricePerMillion: 0.35, outputPricePerMillion: 1.05, provider: 'Google AI' },
  
  // --- CHINESE MODELS (DOMESTIC) ---
  { id: 'glm-4', name: '智谱 GLM-4', inputPricePerMillion: 14.0, outputPricePerMillion: 14.0, provider: 'Zhipu AI' },
  { id: 'kimi-2-6', name: 'Kimi 2.6', inputPricePerMillion: 12.0, outputPricePerMillion: 12.0, provider: 'Moonshot AI' },
  { id: 'kimi-k2-6', name: 'Kimi K2.6', inputPricePerMillion: 15.0, outputPricePerMillion: 15.0, provider: 'Moonshot AI' },
  { id: 'minimax-2-7', name: 'MiniMax 2.7', inputPricePerMillion: 10.0, outputPricePerMillion: 10.0, provider: 'MiniMax' },
];
