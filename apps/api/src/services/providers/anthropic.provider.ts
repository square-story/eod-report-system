import Anthropic from '@anthropic-ai/sdk';
import { logger } from '@/utils/logger';
import { buildPrompt, type ILLMProvider, type SummarizeInput } from './base.provider';

export class AnthropicProvider implements ILLMProvider {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new Anthropic({ apiKey });
    this.model = model ?? 'claude-sonnet-4-6';
  }

  async summarizeActivities(input: SummarizeInput): Promise<string> {
    const prompt = buildPrompt(input);

    logger.info(
      { activitiesCount: input.activities.length, hasRetryContext: !!input.retryContext, provider: 'anthropic', model: this.model },
      'Calling Anthropic API',
    );

    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const textContent = message.content.find((c) => c.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('Anthropic returned no text content');
    }

    const raw = textContent.text.trim();
    const stripped = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

    logger.info('Anthropic API response received');
    return stripped;
  }
}
