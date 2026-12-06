export type Platform = 'twitter' | 'linkedin' | 'youtube' | 'tiktok' | 'instagram' | 'blog';
export type Format = 'thread' | 'script' | 'article' | 'post' | 'meme';
export type Status = 'idea' | 'researching' | 'drafted' | 'scheduled' | 'published' | 'needs_review';

export interface ContentComment {
  id: string;
  author: string;
  text: string;
  createdAt: string; // YYYY-MM-DD HH:MM
}

export interface ContentItem {
  id: string;
  title: string;
  idea: string;
  platform: Platform;
  format: Format;
  tone: string;
  framework: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  timezone?: string; // IANA timezone, e.g. "America/Argentina/Buenos_Aires"
  status: Status;
  body: string;
  imagePrompt?: string;
  imageBytes?: string;
  videoBytes?: string;
  videoUrl?: string;
  tips: string[];
  titleOptions: string[];
  isLocked?: boolean;
  reachEstimate?: number;
  likesEstimate?: number;
  sharesEstimate?: number;
  assignedTo?: string; // e.g. "Sofi (Copywriter)"
  comments?: ContentComment[];
  channelId?: string; // e.g. "canal-personal"
  order?: number;
  tags?: string[];
  publicationChecklist?: Record<string, boolean>;
}

export interface ContentChannel {
  id: string;
  name: string;
  color: string;
  description?: string;
  userId?: string;
}

export interface PlatformConfig {
  id: Platform;
  name: string;
  color: string;
  icon: string;
  formats: { id: Format; name: string; description: string }[];
  placeholderIdea: string;
}

export interface ContentFramework {
  id: string;
  name: string;
  description: string;
  example: string;
  structure: string;
}

export interface GenerationRequest {
  idea: string;
  platform: Platform;
  format: Format;
  tone: string;
  frameworkId?: string;
  customInstructions?: string;
}

export interface GenerationResponse {
  titleOptions: string[];
  body: string;
  imagePrompt: string;
  tips: string[];
}

export interface MediaAsset {
  id: string;
  url: string; // base64 string or public URL
  prompt: string;
  createdAt: string; // YYYY-MM-DD or full timestamp
  associatedPostId?: string;
  associatedPostTitle?: string;
}

export interface ContentVersion {
  id: string;
  userId: string;
  itemId: string;
  title: string;
  idea: string;
  body: string;
  platform: Platform;
  format: Format;
  tone: string;
  tips: string[];
  titleOptions: string[];
  savedAt: string; // YY-MM-DD HH:MM
  versionLabel?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  createdAt: string;
  read: boolean;
  itemId?: string;
}


