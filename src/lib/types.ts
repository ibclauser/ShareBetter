export type Priority = "immediate" | "high" | "medium" | "low";
export type ItemStatus = "pending" | "done";
export type ItemMode = "share" | "save";

export type Profile = {
  id: string;
  email: string;
  phone: string;
  display_name: string;
  avatar_url: string;
  created_at: string;
};

export type Category = {
  id: string;
  pair_id: string | null;
  owner_id: string | null;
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
  original_sender_id: string | null;
  url: string;
  title: string;
  thumbnail_url: string;
  source_app: string;
  category_id: string | null;
  priority: Priority;
  status: ItemStatus;
  mode: ItemMode;
  note: string;
  created_at: string;
  completed_at: string | null;
  category_name?: string | null;
  sender_name?: string | null;
  original_sender_name?: string | null;
};

export type PriorityCounts = Record<Priority, number>;

export type AppBucket = {
  source_app: string;
  counts: PriorityCounts;
  total: number;
};

export type SenderSummary = {
  id: string;
  display_name: string;
  kind: "self" | "person";
  pending: number;
};
