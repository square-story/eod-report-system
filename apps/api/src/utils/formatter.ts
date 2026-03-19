import type { EODReport } from 'shared';
import type { LinkType } from 'shared';

const GROUP_LABELS: Record<LinkType, string> = {
  youtube: 'YouTube',
  docs: 'Docs',
  github: 'GitHub',
  slack: 'Slack',
  figma: 'Figma',
  other: 'Other',
};

const GROUP_ORDER: LinkType[] = ['github', 'youtube', 'docs', 'slack', 'figma', 'other'];

export function toMarkdown(report: EODReport): string {
  const lines: string[] = [];

  lines.push('## Overview', '', report.overview, '');

  lines.push('## ✅ Completed Tasks', '');
  for (const task of report.completedTasks) {
    lines.push(`- ${task}`);
  }
  lines.push('');

  if (report.decisions.length > 0) {
    lines.push('## 🤔 Decisions', '');
    for (const decision of report.decisions) {
      lines.push(`- ${decision}`);
    }
    lines.push('');
  }

  if (report.blockers.length > 0) {
    lines.push('## 🚧 Blockers', '');
    for (const blocker of report.blockers) {
      lines.push(`- ${blocker}`);
    }
    lines.push('');
  }

  if (report.nextSteps.length > 0) {
    lines.push('## 🔜 Next Steps', '');
    for (const step of report.nextSteps) {
      lines.push(`- ${step}`);
    }
    lines.push('');
  }

  if (report.references.length > 0) {
    lines.push('## 🔗 References', '');

    const grouped = new Map<LinkType, typeof report.references>();
    for (const ref of report.references) {
      const key = ref.type as LinkType;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(ref);
    }

    for (const type of GROUP_ORDER) {
      const refs = grouped.get(type);
      if (!refs || refs.length === 0) continue;
      lines.push(`### ${GROUP_LABELS[type]}`, '');
      for (const ref of refs) {
        lines.push(`- [${ref.label || ref.url}](${ref.url})`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}
