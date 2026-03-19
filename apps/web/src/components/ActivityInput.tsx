import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCreateActivity } from '@/hooks/useActivities';
import { detectLinkType } from 'shared';
import type { LinkType } from 'shared';

interface Link {
  url: string;
  label: string;
  type: LinkType;
}

interface Props {
  userId: string;
  teamId: string;
  date: string;
}

const LINK_ICONS: Record<LinkType, string> = {
  youtube: '▶',
  github: '⬡',
  docs: '📄',
  slack: '💬',
  figma: '🎨',
  other: '🔗',
};

export function ActivityInput({ userId, teamId, date }: Props) {
  const [content, setContent] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [links, setLinks] = useState<Link[]>([]);

  const { mutate: createActivity, isPending } = useCreateActivity();

  function handleAddLink() {
    if (!linkUrl.trim()) return;
    const type = detectLinkType(linkUrl);
    setLinks((prev) => [...prev, { url: linkUrl, label: linkLabel || linkUrl, type }]);
    setLinkUrl('');
    setLinkLabel('');
    setShowLinkInput(false);
  }

  function handleRemoveLink(index: number) {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit() {
    if (!content.trim()) return;
    createActivity(
      { userId, teamId, date, content, links },
      {
        onSuccess: () => {
          setContent('');
          setLinks([]);
        },
      },
    );
  }

  return (
    <div className="space-y-3">
      <textarea
        className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        rows={3}
        placeholder="What did you work on today?"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <AnimatePresence>
        {links.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {links.map((link, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.05, ease: [0.23, 1, 0.32, 1] }}
                className="flex items-center gap-1.5 bg-gray-100 rounded-full px-3 py-1 text-xs"
              >
                <span>{LINK_ICONS[link.type]}</span>
                <span className="max-w-[120px] truncate">{link.label}</span>
                <button
                  onClick={() => handleRemoveLink(i)}
                  className="text-gray-400 hover:text-gray-600 ml-1"
                >
                  ×
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLinkInput && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
            className="flex gap-2"
          >
            <input
              className="flex-1 border border-gray-200 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onBlur={() => {
                if (linkUrl) detectLinkType(linkUrl);
              }}
            />
            <input
              className="w-32 border border-gray-200 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Label (optional)"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <button
              onClick={handleAddLink}
              className="px-3 py-1.5 bg-gray-100 rounded text-sm hover:bg-gray-200 transition-colors"
            >
              Add
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowLinkInput((v) => !v)}
          className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          + Add link
        </button>
        <button
          onClick={handleSubmit}
          disabled={!content.trim() || isPending}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-blue-700 active:scale-[0.97] transition-transform"
          style={{ transition: 'transform 0.1s, opacity 0.1s' }}
        >
          {isPending ? 'Saving…' : 'Log Activity'}
        </button>
      </div>
    </div>
  );
}
