import { motion, AnimatePresence } from 'framer-motion';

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
    <motion.button
      onClick={onClick}
      disabled={isDisabled}
      whileTap={{ scale: isDisabled ? 1 : 0.97 }}
      transition={{ duration: 0.08 }}
      className="relative px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium text-sm disabled:opacity-60 hover:bg-indigo-700"
      style={{ transition: 'background-color 0.15s, opacity 0.15s' }}
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={phase}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
          className="flex items-center gap-2"
        >
          {phase === 'generating' && (
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
          )}
          {LABELS[phase]}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
