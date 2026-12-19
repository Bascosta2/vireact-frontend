import type { EditProjectSummary } from '@/api/editor';
import { displayVideoTitle, isMachineName } from '@/lib/video-file';

/** Upload titles can be filenames, including downloader-prefixed IDs. */
export function projectTitle({ title, createdAt }: Pick<EditProjectSummary, 'title' | 'createdAt'>) {
  const cleaned = displayVideoTitle(title, createdAt);
  const name = isMachineName(cleaned) || /^(?:[a-f0-9]{24}|\d{10,}|untitled video)$/i.test(cleaned)
    ? displayVideoTitle(undefined, createdAt)
    : cleaned;
  return name === 'Untitled video' ? 'Video edit' : name;
}
