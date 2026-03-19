import { motion, AnimatePresence } from 'framer-motion';
import { useActivities, useDeleteActivity } from '@/hooks/useActivities';
import { listContainerVariants, listItemVariants } from '@/lib/animations';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ExternalLinkIcon, TrashIcon } from 'lucide-react';

interface Props {
  userId: string;
  teamId: string;
  date: string;
}

export function ActivityList({ userId, teamId, date }: Props) {
  const { data: activities, isLoading } = useActivities(date, userId, teamId);
  const { mutate: deleteActivity } = useDeleteActivity();

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading activities…</p>;
  if (!activities || activities.length === 0)
    return <p className="text-sm text-muted-foreground">No activities logged yet.</p>;

  return (
    <motion.ul
      variants={listContainerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-2"
    >
      <AnimatePresence>
        {activities.map((activity) => (
          <motion.li
            key={activity._id}
            variants={listItemVariants}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            layout
          >
            <Card className="p-3 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{activity.content}</p>
                {activity.links && activity.links.length > 0 && (
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {activity.links.map((link, i) => (
                      <Button key={i} variant="link" size="sm" className="h-auto p-0 text-xs" render={
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      }>
                        <ExternalLinkIcon className="size-3 mr-1" />
                        <span className="truncate max-w-[150px]">{link.label || link.url}</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() =>
                        deleteActivity({ id: activity._id, date: activity.date, userId: activity.userId })
                      }
                    />
                  }>
                    <TrashIcon className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent>Delete activity</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </Card>
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
