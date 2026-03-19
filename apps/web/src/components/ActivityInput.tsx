import { useState } from 'react';
import { useCreateActivity } from '@/hooks/useActivities';
import { detectLinkType } from 'shared';
import type { LinkType } from 'shared';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldGroup } from '@/components/ui/field';
import { InputGroup, InputGroupInput, InputGroupAddon } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import {
  PlayIcon,
  HexagonIcon,
  FileTextIcon,
  MessageSquareIcon,
  PaletteIcon,
  LinkIcon as GenericLinkIcon,
  XIcon,
  PlusIcon
} from 'lucide-react';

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

const LINK_ICONS: Record<LinkType, React.ElementType> = {
  youtube: PlayIcon,
  github: HexagonIcon,
  docs: FileTextIcon,
  slack: MessageSquareIcon,
  figma: PaletteIcon,
  other: GenericLinkIcon,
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
    <FieldGroup className="space-y-4">
      <Field>
        <FieldLabel className="sr-only">What did you work on today?</FieldLabel>
        <Textarea
          placeholder="What did you work on today?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="resize-none min-h-[100px]"
          disabled={isPending}
        />
      </Field>

      {links.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {links.map((link, i) => {
            const Icon = LINK_ICONS[link.type];
            return (
              <Badge
                key={i}
                variant="secondary"
                className="gap-1 animate-in zoom-in-95 duration-200"
              >
                <Icon className="size-3" />
                <span className="max-w-[120px] truncate">{link.label}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveLink(i)}
                  className="ml-1 text-muted-foreground hover:text-foreground active:scale-95 transition-transform"
                >
                  <XIcon className="size-3" />
                </button>
              </Badge>
            );
          })}
        </div>
      )}

      {showLinkInput && (
        <InputGroup className="animate-in slide-in-from-top-1 duration-200">
          <InputGroupInput
            placeholder="URL"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onBlur={() => {
              if (linkUrl) detectLinkType(linkUrl);
            }}
          />
          <InputGroupInput
            placeholder="Label (optional)"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            className="w-32"
          />
          <InputGroupAddon>
            <Button type="button" variant="secondary" className='h-5' onClick={handleAddLink}>
              Add
            </Button>
          </InputGroupAddon>
        </InputGroup>
      )}

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowLinkInput((v) => !v)}
        >
          <PlusIcon data-icon="inline-start" /> Add link
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!content.trim() || isPending}
          className="transition-transform active:scale-[0.97] ease-out duration-150"
        >
          {isPending && <Spinner data-icon="inline-start" />}
          {isPending ? 'Saving…' : 'Log Activity'}
        </Button>
      </div>
    </FieldGroup>
  );
}
