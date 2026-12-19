export const VIDEO_ACCEPT = '.mp4,.mov,.avi,.mkv,.webm';
export const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'mkv', 'webm'] as const;
/** Same limits as the editor: up to 3 minutes, and 500 MB (a 2-3 minute phone video is often 200-500 MB). */
export const VIDEO_MAX_BYTES = 500 * 1024 * 1024;
export const VIDEO_MIN_SECONDS = 5;
export const VIDEO_MAX_SECONDS = 180;

/** Shown under every dropzone (Home and New analysis). */
export const VIDEO_RULES_HINT = 'MP4, MOV, AVI, MKV or WEBM. 5 seconds to 3 minutes. Up to 500 MB.';

/** 73 -> "73 seconds", 200 -> "3 min 20 s". */
const formatLength = (seconds: number) => {
  const s = Math.round(seconds);
  return s < 120 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`;
};

export const VIDEO_ERRORS = {
  missing: 'Select a video to analyze',
  type: 'The selected file must be an MP4, MOV, AVI, MKV or WEBM',
  size: 'The selected file must be smaller than 500 MB',
  empty: 'The selected file is empty',
  unreadable: 'The selected file could not be read as a video. Try another file.',
  uploadFailed: 'The video could not be uploaded. Try again.',
  duration: (seconds: number) =>
    `The selected video must be between 5 seconds and 3 minutes long. This one is ${formatLength(seconds)}.`,
} as const;

export const fileExtension = (name: string): string => name.split('.').pop()?.toLowerCase() ?? '';

/** Checks that need no decoding. Returns an error message or null. */
export const validateVideoFile = (file: Pick<File, 'name' | 'size'>): string | null => {
  if (!(VIDEO_EXTENSIONS as readonly string[]).includes(fileExtension(file.name))) return VIDEO_ERRORS.type;
  if (file.size === 0) return VIDEO_ERRORS.empty;
  if (file.size > VIDEO_MAX_BYTES) return VIDEO_ERRORS.size;
  return null;
};

export const validateVideoDuration = (seconds: number): string | null => {
  if (!Number.isFinite(seconds)) return null;
  if (seconds < VIDEO_MIN_SECONDS || seconds > VIDEO_MAX_SECONDS) return VIDEO_ERRORS.duration(seconds);
  return null;
};

const DOWNLOADER_PREFIX = /^(?:snapinsta\.to|ssstik\.io|ytdown\.com|savefrom\.net|snaptik\.app|copy)[ _-]+/i;

/** Readable title from a raw upload filename: drops downloader prefixes and the extension, sentence case. */
export const cleanVideoTitle = (raw: string): string => {
  let name = raw.trim().replace(/\.[a-z0-9]{2,4}$/i, '');
  let previous = '';
  while (previous !== name) {
    previous = name;
    name = name.replace(DOWNLOADER_PREFIX, '');
  }
  name = name.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!name) return 'Untitled video';
  const lower = name === name.toUpperCase() ? name.toLowerCase() : name;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

/**
 * Undo UTF-8 text that was read as Latin-1 somewhere upstream ("CurseÃ°Â" back to an emoji).
 * Returns the input unchanged when it is not that kind of garbling.
 */
export const repairMojibake = (text: string): string => {
  if (!/[Â-ô][\u0080-¿]/.test(text) || [...text].some((c) => c.charCodeAt(0) > 0xff)) return text;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(text, (c) => c.charCodeAt(0)));
  } catch {
    return text;
  }
};

/** File names that are only an id (platform downloads, uuids): nothing a person would recognise. */
const MACHINE_NAME = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[A-Za-z0-9_-]{28,})$/i;

/** Names a phone or camera stamps on a file ("ScreenRecording 10-12-2026 14-03", "IMG_4821", "RPReplay_Final1699"). */
const DEVICE_NAME = /^(?:screen ?recording|screen recording|rpreplay|img|vid|pxl|mvi|dsc|trim|snapchat|video|movie|clip|untitled|export|final|copy)(?:[\s_.:-]*(?:final|copy|\d+|[0-9a-f]{6,}|\(\d+\)|am|pm))*$/i;

/** True when a file name says nothing about the video (an id or a device stamp). */
export const isMachineName = (filename: string | undefined | null): boolean => {
  const raw = (filename ?? '').trim().replace(/\.[a-z0-9]{2,4}$/i, '');
  if (!raw) return true;
  return MACHINE_NAME.test(raw) || DEVICE_NAME.test(raw) || DEVICE_NAME.test(raw.replace(/[\d\s_.:-]+$/, ''));
};

/** Title for lists and pickers: cleaned, encoding repaired, and "Video from Apr 27" for id-only names. */
export const displayVideoTitle = (filename: string | undefined, createdAt?: string): string => {
  const raw = (filename ?? '').trim().replace(/\.[a-z0-9]{2,4}$/i, '');
  const date = createdAt ? new Date(createdAt) : null;
  if (!raw || /^untitled video$/i.test(raw) || isMachineName(raw)) {
    return date && !Number.isNaN(date.getTime())
      ? `Video from ${shortDate(createdAt)}`
      : 'Untitled video';
  }
  return cleanVideoTitle(repairMojibake(filename ?? ''));
};

const shortDate = (createdAt?: string) => {
  const date = createdAt ? new Date(createdAt) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
};

const appDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const formatAppDate = (value: Date | string | number) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : appDate.format(date);
};

/** What a list needs to name a video. */
export interface NameableVideo {
  filename?: string;
  title?: string | null;
  sourceTitle?: string | null;
  autoTitle?: string | null;
  createdAt?: string;
}

/**
 * The name to show for a video everywhere: the creator's own name, then the platform title, then a
 * readable file name, then the first words spoken in it, then "Video from Nov 12".
 */
export const videoName = (v: NameableVideo): string => {
  const own = v.title?.trim();
  if (own && !/^untitled video$/i.test(own) && !isMachineName(own)) return own;
  const source = v.sourceTitle?.trim();
  if (source && !/^untitled video$/i.test(source) && !isMachineName(source)) return cleanVideoTitle(repairMojibake(source));
  if (!isMachineName(v.filename) && !/^untitled video(?:\.\w+)?$/i.test(v.filename ?? '')) return cleanVideoTitle(repairMojibake(v.filename ?? ''));
  const spoken = v.autoTitle?.trim();
  if (spoken) return `“${spoken.charAt(0).toUpperCase()}${spoken.slice(1)}”`;
  const day = shortDate(v.createdAt);
  return day ? `Video from ${day}` : 'Untitled video';
};

export const formatFileSize = (bytes: number): string => {
  if (!bytes) return '0 MB';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatDuration = (seconds?: number | null): string => {
  if (seconds == null || !Number.isFinite(seconds)) return '';
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Score colors used across the app: 70+ good, 40 to 69 fair, under 40 weak. */
export const scoreTone = (score: number): 'success' | 'warning' | 'danger' =>
  score >= 70 ? 'success' : score >= 40 ? 'warning' : 'danger';

const SCORE_LABELS = { success: 'Strong', warning: 'Fair', danger: 'Needs work' } as const;
export const scoreWord = (score: number) => SCORE_LABELS[scoreTone(score)];
