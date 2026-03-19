import { env } from '@/config/env';
import { OpenAIProvider } from './providers/openai.provider';
import { AnthropicProvider } from './providers/anthropic.provider';
import type { ILLMProvider, SummarizeInput } from './providers/base.provider';

function createProvider(): ILLMProvider {
  switch (env.LLM_PROVIDER) {
    case 'openai':
      return new OpenAIProvider(env.LLM_API_KEY, env.LLM_MODEL);
    case 'anthropic':
      return new AnthropicProvider(env.LLM_API_KEY, env.LLM_MODEL);
  }
}

const provider = createProvider();

export const llmService = {
  summarizeActivities: (input: SummarizeInput) => provider.summarizeActivities(input),
};
