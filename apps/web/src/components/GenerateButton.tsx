import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

type Phase = 'idle' | 'generating' | 'done';

interface Props {
  phase: Phase;
  onClick: () => void;
}

const LABELS: Record<Phase, string> = {
  idle: 'Generate EOD Report',
  generating: 'Generating…',
  done: 'Done!',
};

export function GenerateButton({ phase, onClick }: Props) {
  const isDisabled = phase === 'generating';

  return (
    <Button
      size="lg"
      onClick={onClick}
      disabled={isDisabled}
      className="relative min-w-[200px] transition-transform active:scale-[0.97] ease-out duration-150"
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={phase}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.15 }}
          className="flex items-center gap-2 absolute inset-0 justify-center"
        >
          {phase === 'generating' && <Spinner className="size-4" />}
          {LABELS[phase]}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
