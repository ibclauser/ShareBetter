import type { Priority } from "@/src/theme";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
};

export type Category = {
  id: string;
  name: string;
};

export type Item = {
  id: string;
  url: string;
  title: string;
  note: string;
  priority: Priority;
  category_name?: string | null;
  source_app: string;
  created_at: string;
  status: "pending" | "done";
  mode: "share" | "save";
  sender_name?: string | null;
};

export type PairPayload = {
  viewer: Profile;
  partner: Profile | null;
  categories: Category[];
};
