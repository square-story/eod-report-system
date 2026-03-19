import OpenAI from 'openai';
import { logger } from '@/utils/logger';
import { buildPrompt, type ILLMProvider, type SummarizeInput } from './base.provider';

export class OpenAIProvider implements ILLMProvider {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new OpenAI({ apiKey });
    this.model = model ?? 'gpt-4o';
  }

  async summarizeActivities(input: SummarizeInput): Promise<string> {
    const prompt = buildPrompt(input);

    logger.info(
      { activitiesCount: input.activities.length, hasRetryContext: !!input.retryContext, provider: 'openai', model: this.model },
      'Calling OpenAI API',
    );

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: 1500,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
    });

    const raw = response.choices[0]?.message?.content?.trim() ?? '';
    if (!raw) {
      throw new Error('OpenAI returned no text content');
    }

    // Defensive: strip fences in case they appear despite json_object mode
    const stripped = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

    logger.info('OpenAI API response received');
    return stripped;
  }
}
