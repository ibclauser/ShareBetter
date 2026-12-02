export type Priority = "low" | "medium" | "high" | "now";
export type ItemStatus = "pending" | "done";
export type ItemMode = "share" | "save";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string;
  created_at: string;
};

export type Category = {
  id: string;
  pair_id: string;
  name: string;
  created_by: string;
  position: number;
  created_at: string;
};

export type SharedItem = {
  id: string;
  pair_id: string | null;
  sender_id: string;
  recipient_id: string | null;
  url: string;
  title: string;
  source_app: string;
  category_id: string | null;
  priority: Priority;
  status: ItemStatus;
  mode: ItemMode;
  created_at: string;
  completed_at: string | null;
  category_name?: string | null;
  sender_name?: string | null;
};

export type PriorityCounts = {
  now: number;
  high: number;
  medium: number;
  low: number;
};

export type AppBucket = {
  source_app: string;
  counts: PriorityCounts;
  total: number;
};
