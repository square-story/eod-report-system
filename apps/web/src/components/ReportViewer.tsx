import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUpdateReport } from '@/hooks/useReport';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel, FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import {
  PlayIcon,
  HexagonIcon,
  FileTextIcon,
  MessageSquareIcon,
  PaletteIcon,
  LinkIcon as GenericLinkIcon,
  XIcon,
  EditIcon
} from 'lucide-react';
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

const LINK_ICONS: Record<LinkType, React.ElementType> = {
  youtube: PlayIcon,
  github: HexagonIcon,
  docs: FileTextIcon,
  slack: MessageSquareIcon,
  figma: PaletteIcon,
  other: GenericLinkIcon,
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
    <Card className="overflow-hidden border-gray-100 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between bg-muted/50 pb-4">
        <div>
          <CardTitle className="text-lg">EOD Report — {report.date}</CardTitle>
          <Badge variant={report.status === 'FINAL' ? 'default' : 'secondary'} className="mt-2 text-xs">
            {report.status}
          </Badge>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setIsEditing((v) => !v)}
        >
          {isEditing ? <XIcon data-icon="inline-start" /> : <EditIcon data-icon="inline-start" />}
          {isEditing ? 'Cancel' : 'Edit'}
        </Button>
      </CardHeader>

      <CardContent className="pt-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {isEditing ? (
            <motion.div
              key="edit"
              initial={{ opacity: 0, filter: 'blur(4px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <FieldGroup>
                <Field>
                  <FieldLabel className="sr-only">Report Markdown</FieldLabel>
                  <Textarea
                    className="min-h-[300px] font-mono text-sm transition-opacity"
                    value={editedMarkdown}
                    onChange={(e) => setEditedMarkdown(e.target.value)}
                    disabled={isPending}
                  />
                </Field>
              </FieldGroup>
              <div className="flex justify-end">
                <Button 
                  onClick={handleSave} 
                  disabled={isPending}
                  className="transition-transform active:scale-[0.97] ease-out duration-150"
                >
                  {isPending && <Spinner data-icon="inline-start" />}
                  Save as Final
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="view"
              initial={{ opacity: 0, filter: 'blur(4px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <Section title="Overview">
                <p className="text-sm text-muted-foreground">{structured.overview}</p>
              </Section>

              <Section title="✅ Completed Tasks">
                <ul className="list-disc list-inside space-y-1">
                  {structured.completedTasks.map((t, i) => (
                    <li key={i} className="text-sm text-muted-foreground">{t}</li>
                  ))}
                </ul>
              </Section>

              {structured.decisions.length > 0 && (
                <Section title="🤔 Decisions">
                  <ul className="list-disc list-inside space-y-1">
                    {structured.decisions.map((d, i) => (
                      <li key={i} className="text-sm text-muted-foreground">{d}</li>
                    ))}
                  </ul>
                </Section>
              )}

              {structured.blockers.length > 0 && (
                <Section title="🚧 Blockers">
                  <ul className="list-disc list-inside space-y-1">
                    {structured.blockers.map((b, i) => (
                      <li key={i} className="text-sm text-muted-foreground">{b}</li>
                    ))}
                  </ul>
                </Section>
              )}

              {structured.nextSteps.length > 0 && (
                <Section title="🔜 Next Steps">
                  <ul className="list-disc list-inside space-y-1">
                    {structured.nextSteps.map((s, i) => (
                      <li key={i} className="text-sm text-muted-foreground">{s}</li>
                    ))}
                  </ul>
                </Section>
              )}

              {(structured.references ?? []).length > 0 && (
                <Section title="🔗 References">
                  {TYPE_GROUPS.map((type) => {
                    const refs = groupedRefs.get(type);
                    if (!refs || refs.length === 0) return null;
                    const Icon = LINK_ICONS[type];
                    return (
                      <div key={type} className="mb-3">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                          <Icon className="size-3" /> {TYPE_LABELS[type]}
                        </p>
                        <ul className="space-y-1">
                          {refs.map((ref, i) => (
                            <li key={i}>
                              <Button variant="link" size="sm" className="h-auto p-0 text-xs" render={
                                <a
                                  href={ref.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                />
                              }>
                                {ref.label || ref.url}
                              </Button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </Section>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground mb-2">{title}</h3>
      {children}
    </div>
  );
}
