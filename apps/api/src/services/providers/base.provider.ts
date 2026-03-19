import type { ActivityLink } from 'shared';

export interface SummarizeInput {
  activities: string[];
  links: ActivityLink[];
  retryContext?: string;
}

export interface ILLMProvider {
  summarizeActivities(input: SummarizeInput): Promise<string>;
}

export function buildPrompt(input: SummarizeInput): string {
  const activitiesText = input.activities
    .map((a, i) => `${i + 1}. ${a}`)
    .join('\n');

  const linksJson = JSON.stringify(input.links, null, 2);

  let prompt = `You are an expert at writing end-of-day engineering reports.

Analyze the following activities logged by a team member and produce a structured JSON summary.

Activities:
${activitiesText}

Attached links from today's activities:
${linksJson}

Return ONLY valid JSON matching this exact schema (no markdown fences, no explanation):
{
  "overview": "string (min 10 chars) — 1-2 sentence summary of the day",
  "completedTasks": ["array of completed task descriptions (min 1 item)"],
  "decisions": ["array of decisions made (can be empty)"],
  "blockers": ["array of blockers encountered (can be empty)"],
  "nextSteps": ["array of next steps planned (can be empty)"],
  "references": [{ "url": "string", "label": "string", "type": "youtube|docs|github|slack|figma|other" }]
}

IMPORTANT: Include ALL provided links in the references array, preserving their url, label, and type exactly as given. Do not infer or create new URLs.`;

  if (input.retryContext) {
    prompt += `\n\nPREVIOUS ATTEMPT VALIDATION ERRORS — fix these in your response:\n${input.retryContext}`;
  }

  return prompt;
}
