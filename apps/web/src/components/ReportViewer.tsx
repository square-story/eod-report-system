import { useState } from 'react';
import { motion } from 'framer-motion';
import { useUpdateReport } from '@/hooks/useReport';
import { fadeInUp } from '@/lib/animations';
import type { EODReport, LinkType } from 'shared';

interface Report {
  _id: string;
  structured: EODReport;
  markdown: string;
  status: 'DRAFT' | 'FINAL';
  date: string;
}

interface Props {
  report: Report;
}

const LINK_ICONS: Record<LinkType, string> = {
  youtube: '▶',
  github: '⬡',
  docs: '📄',
  slack: '💬',
  figma: '🎨',
  other: '🔗',
};

const TYPE_GROUPS: LinkType[] = ['github', 'youtube', 'docs', 'slack', 'figma', 'other'];
const TYPE_LABELS: Record<LinkType, string> = {
  github: 'GitHub',
  youtube: 'YouTube',
  docs: 'Docs',
  slack: 'Slack',
  figma: 'Figma',
  other: 'Other',
};

export function ReportViewer({ report }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedMarkdown, setEditedMarkdown] = useState(report.markdown);
  const { mutate: updateReport, isPending } = useUpdateReport();

  function handleSave() {
    updateReport(
      { id: report._id, data: { markdown: editedMarkdown, status: 'FINAL' } },
      { onSuccess: () => setIsEditing(false) },
    );
  }

  const { structured } = report;
  const groupedRefs = new Map<LinkType, typeof structured.references>();

  for (const ref of structured.references ?? []) {
    const key = ref.type as LinkType;
    if (!groupedRefs.has(key)) groupedRefs.set(key, []);
    groupedRefs.get(key)!.push(ref);
  }

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">EOD Report — {report.date}</h2>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              report.status === 'FINAL' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
            }`}
          >
            {report.status}
          </span>
        </div>
        <button
          onClick={() => setIsEditing((v) => !v)}
          className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          {isEditing ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {isEditing ? (
        <div className="space-y-3">
          <textarea
            className="w-full border border-gray-200 rounded-lg p-3 text-sm font-mono resize-y min-h-[300px] focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={editedMarkdown}
            onChange={(e) => setEditedMarkdown(e.target.value)}
            style={{
              filter: isPending ? 'blur(2px)' : 'none',
              opacity: isPending ? 0.7 : 1,
              transition: 'filter 0.15s, opacity 0.15s',
            }}
          />
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-green-700 active:scale-[0.97] transition-transform"
          >
            {isPending ? 'Saving…' : 'Save as Final'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <Section title="Overview">
            <p className="text-sm text-gray-700">{structured.overview}</p>
          </Section>

          <Section title="✅ Completed Tasks">
            <ul className="list-disc list-inside space-y-1">
              {structured.completedTasks.map((t, i) => (
                <li key={i} className="text-sm text-gray-700">{t}</li>
              ))}
            </ul>
          </Section>

          {structured.decisions.length > 0 && (
            <Section title="🤔 Decisions">
              <ul className="list-disc list-inside space-y-1">
                {structured.decisions.map((d, i) => (
                  <li key={i} className="text-sm text-gray-700">{d}</li>
                ))}
              </ul>
            </Section>
          )}

          {structured.blockers.length > 0 && (
            <Section title="🚧 Blockers">
              <ul className="list-disc list-inside space-y-1">
                {structured.blockers.map((b, i) => (
                  <li key={i} className="text-sm text-gray-700">{b}</li>
                ))}
              </ul>
            </Section>
          )}

          {structured.nextSteps.length > 0 && (
            <Section title="🔜 Next Steps">
              <ul className="list-disc list-inside space-y-1">
                {structured.nextSteps.map((s, i) => (
                  <li key={i} className="text-sm text-gray-700">{s}</li>
                ))}
              </ul>
            </Section>
          )}

          {(structured.references ?? []).length > 0 && (
            <Section title="🔗 References">
              {TYPE_GROUPS.map((type) => {
                const refs = groupedRefs.get(type);
                if (!refs || refs.length === 0) return null;
                return (
                  <div key={type} className="mb-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      {LINK_ICONS[type]} {TYPE_LABELS[type]}
                    </p>
                    <ul className="space-y-1">
                      {refs.map((ref, i) => (
                        <li key={i}>
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline"
                          >
                            {ref.label || ref.url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </Section>
          )}
        </div>
      )}
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 mb-2">{title}</h3>
      {children}
    </div>
  );
}
