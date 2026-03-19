export type LinkType = 'youtube' | 'docs' | 'github' | 'slack' | 'figma' | 'other';

export interface ActivityLink {
  url: string;
  label?: string;
  type: LinkType;
}

export type JobStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'RETRYING';
export type JobType = 'INGEST' | 'SUMMARIZE' | 'VALIDATE' | 'FORMAT';
export type ReportStatus = 'DRAFT' | 'FINAL';

export interface JobUpdate {
  jobId: string;
  type: JobType;
  status: JobStatus;
  message?: string;
}

export function detectLinkType(url: string): LinkType {
  try {
    const hostname = new URL(url).hostname;
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'youtube';
    if (hostname.includes('github.com')) return 'github';
    if (hostname.includes('slack.com')) return 'slack';
    if (hostname.includes('figma.com')) return 'figma';
    if (
      hostname.includes('docs.google.com') ||
      hostname.includes('notion.so') ||
      hostname.includes('confluence') ||
      hostname.includes('readthedocs.io')
    )
      return 'docs';
    return 'other';
  } catch {
    return 'other';
  }
}
