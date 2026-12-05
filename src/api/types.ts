// Shapes from api/openapi.yaml in the kukijar repo (only what the app reads).

export type Person = { handle: string; name: string; color: string; photo_url: string | null };

export type Kind = { id: string; emoji: string; label: string };

export type Reactions = { top: Kind[]; summary: string; mine: string | null };

export type TrackRef = { id?: string; slug: string; title: string };

export type TrackStatus = 'active' | 'paused' | 'completed';

export type TrackDetail = TrackRef & {
  description: string;
  status: TrackStatus;
  topics: string[];
  created_at: string;
};

export type FollowedTrack = TrackRef & { status: string; owner: Person };

export type Card = {
  id: string;
  author: Person;
  track: TrackRef;
  created_at: string;
  html: string;
  folded: boolean;
  saved_at?: string;
  reactions: Reactions;
  saved: boolean;
  own: boolean;
  share_url: string;
};

export type CardPage = { items: Card[]; next?: string };

export type FeedPage = CardPage & {
  following: FollowedTrack[];
  prompts: { track: TrackRef; owner: Person }[];
};

export type Thread = {
  id: string;
  author: Person;
  track: TrackRef & { status: string };
  created_at: string;
  updated_at: string;
  folded: boolean;
  number: number;
  total: number;
  topic: { slug: string; name: string; others: number } | null;
  chunks: { position: number; html: string; markdown?: string }[];
  following: boolean;
  reactions: Reactions;
  saved: boolean;
  own: boolean;
  share_url: string;
  // The author only.
  reactors?: {
    counts: Record<string, number>;
    total: number;
    people: (Person & { kind: string; at: string; track_title: string })[];
  };
  slop_reasons?: { text: string; at: string }[];
};

export type Standing = {
  can_post: boolean;
  trust: 'Rebuilding' | 'Steady' | 'Trusted';
  posts_left: number;
  posts_limit: number;
  invites_left: number;
  probation: null | {
    people: number;
    posts: number;
    folded: boolean;
    days_left: number;
    slow_posts: number;
    slow_days_left: number;
  };
};

export type NotificationSettings = { reactions: boolean; follows: boolean; new_tracks: boolean };

export type Me = Person & {
  bio: string;
  invited_by: Person | null;
  provider: string;
  unread: boolean;
  standing: Standing;
  notification_settings: NotificationSettings;
};

export type Token = {
  token: string;
  expires_at: string;
  onboarded: boolean;
  provider: 'github' | 'google' | 'apple';
  suggested_name?: string;
};

export type Activity = { weeks: boolean[]; active: number };

export type Profile = Person & {
  bio: string;
  invited_by: Person | null;
  joined_at: string;
  is_me: boolean;
  follow: { all?: boolean; tracks?: string[] };
  tracks: (TrackDetail & { latest_html: string; recent_posts: number; activity: Activity })[];
};
