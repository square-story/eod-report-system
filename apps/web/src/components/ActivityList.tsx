import { motion, AnimatePresence } from 'framer-motion';
import { useActivities, useDeleteActivity } from '@/hooks/useActivities';
import { listContainerVariants, listItemVariants } from '@/lib/animations';

interface Props {
  userId: string;
  teamId: string;
  date: string;
}

export function ActivityList({ userId, teamId, date }: Props) {
  const { data: activities, isLoading } = useActivities(date, userId, teamId);
  const { mutate: deleteActivity } = useDeleteActivity();

  if (isLoading) return <p className="text-sm text-gray-500">Loading activities…</p>;
  if (!activities || activities.length === 0)
    return <p className="text-sm text-gray-400">No activities logged yet.</p>;

  return (
    <motion.ul
      variants={listContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-2"
    >
      <AnimatePresence>
        {activities.map((activity) => (
          <motion.li
            key={activity._id}
            variants={listItemVariants}
            exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
            layout
            className="flex items-start justify-between gap-3 p-3 bg-white rounded-lg border border-gray-100 shadow-sm"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-800">{activity.content}</p>
              {activity.links && activity.links.length > 0 && (
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  {activity.links.map((link, i) => (
                    <a
                      key={i}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline"
                    >
                      {link.label || link.url}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() =>
                deleteActivity({ id: activity._id, date: activity.date, userId: activity.userId })
              }
              className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0 text-xs"
            >
              ✕
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
