import Axios from './index';
import type { AccountPlatform } from './accounts';

/** Scheduled posting to connected accounts (backend /accounts/posting). */

export type PostStatus = 'scheduled' | 'publishing' | 'processing' | 'published' | 'failed' | 'cancelled';
export type TikTokPrivacy = 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'FOLLOWER_OF_CREATOR' | 'SELF_ONLY';

export interface PostingAccount {
  id: string;
  platform: AccountPlatform;
  handle: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  status: 'active' | 'needs_reauth';
  canPost: boolean;
  /** Why it cannot post: posting not switched on for the platform, reconnect, or the posting permission is missing. */
  reason: 'not_available' | 'reconnect' | 'needs_permission' | null;
}

export interface ScheduledPost {
  id: string;
  groupId: string;
  accountId: string;
  platform: AccountPlatform;
  caption: string;
  title: string | null;
  options: Record<string, unknown>;
  media: { source: 'upload' | 'render'; fileName: string | null; durationSec: number | null; projectId: string | null };
  scheduledAt: string;
  status: PostStatus;
  url: string | null;
  note: string | null;
  error: string | null;
  publishedAt: string | null;
  attempts: number;
  videoId: string | null;
}

export interface PostingOverview {
  platforms: { id: AccountPlatform; name: string; configured: boolean; posting: boolean }[];
  accounts: PostingAccount[];
  posts: ScheduledPost[];
  limits: { maxBytes: number; maxAheadDays: number; caption: Record<AccountPlatform, number>; titleMax: number };
}

export interface CreatorInfo {
  username: string | null;
  nickname: string | null;
  privacyOptions: TikTokPrivacy[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxDurationSec: number | null;
}

export type PostMedia =
  | { source: 'upload'; key: string; durationSec: number | null; fileName: string | null }
  | { source: 'render'; projectId: string };

export interface NewPostInput {
  accountIds: string[];
  media: PostMedia;
  caption: string;
  title?: string;
  /** ISO time; omitted posts now. */
  scheduledAt?: string;
  consent?: boolean;
  options: {
    tiktok?: { privacyLevel: TikTokPrivacy | ''; disableComment: boolean; disableDuet: boolean; disableStitch: boolean; brandedContent: boolean; yourBrand: boolean; aiGenerated: boolean };
    youtube?: { privacy: 'public' | 'unlisted' | 'private'; madeForKids: boolean };
    instagram?: { shareToFeed: boolean };
  };
}

export const getPosting = async (): Promise<PostingOverview> => (await Axios.get<{ data: PostingOverview }>('/accounts/posting')).data.data;

export const getCreatorInfo = async (accountId: string): Promise<CreatorInfo | null> =>
  (await Axios.get<{ data: { creatorInfo: CreatorInfo | null } }>(`/accounts/${accountId}/creator-info`)).data.data.creatorInfo;

export const getPostUploadUrl = async (file: File): Promise<{ key: string; url: string }> =>
  (await Axios.post<{ data: { key: string; url: string } }>('/accounts/posting/upload-url', { contentType: file.type, sizeBytes: file.size, fileName: file.name })).data.data;

export const createPosts = async (input: NewPostInput): Promise<{ groupId: string; posts: ScheduledPost[] }> =>
  (await Axios.post<{ data: { groupId: string; posts: ScheduledPost[] } }>('/accounts/posting', input)).data.data;

export const updateScheduledPost = async (id: string, body: { scheduledAt?: string; caption?: string; title?: string }): Promise<ScheduledPost> =>
  (await Axios.patch<{ data: { post: ScheduledPost } }>(`/accounts/posting/${id}`, body)).data.data.post;

export const cancelScheduledPost = async (id: string): Promise<ScheduledPost> =>
  (await Axios.delete<{ data: { post: ScheduledPost } }>(`/accounts/posting/${id}`)).data.data.post;

export const retryScheduledPost = async (id: string): Promise<ScheduledPost> =>
  (await Axios.post<{ data: { post: ScheduledPost } }>(`/accounts/posting/${id}/retry`)).data.data.post;
