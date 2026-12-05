import { emptyCounts } from "@/lib/priorities";
import type { AppBucket, Priority, Profile, SenderSummary, SharedItem } from "@/lib/types";

export type CategoryGroup = {
  id: string;
  name: string;
  items: SharedItem[];
  unwatched: number;
  hasImmediate: boolean;
};

const PRIORITY_RANK: Record<Priority, number> = {
  immediate: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function bucketByApp(items: SharedItem[]): AppBucket[] {
  const map = new Map<string, AppBucket>();
  for (const item of items) {
    const key = item.source_app || "link";
    let bucket = map.get(key);
    if (!bucket) {
      bucket = { source_app: key, counts: emptyCounts(), total: 0 };
      map.set(key, bucket);
    }
    if (item.status === "pending" && bucket.counts[item.priority] !== undefined) {
      bucket.counts[item.priority] += 1;
      bucket.total += 1;
    }
  }
  return [...map.values()].sort(
    (a, b) => b.total - a.total || a.source_app.localeCompare(b.source_app),
  );
}

/** Categories with an unwatched Immediate share stay on top. Everyone else is most-unwatched first. */
export function groupItemsByCategory(
  items: SharedItem[],
  sort: "newest" | "priority" = "newest",
): CategoryGroup[] {
  const map = new Map<string, CategoryGroup>();
  for (const item of items) {
    const id = item.category_id || "none";
    const name = item.category_name || "Uncategorized";
    let group = map.get(id);
    if (!group) {
      group = { id, name, items: [], unwatched: 0, hasImmediate: false };
      map.set(id, group);
    }
    group.items.push(item);
    if (item.status === "pending") {
      group.unwatched += 1;
      if (item.priority === "immediate") group.hasImmediate = true;
    }
  }
  for (const group of map.values()) {
    group.items.sort((a, b) => compareItems(a, b, sort));
  }
  return [...map.values()].sort(compareGroups);
}

function compareGroups(a: CategoryGroup, b: CategoryGroup) {
  if (a.hasImmediate !== b.hasImmediate) return a.hasImmediate ? -1 : 1;
  if (a.unwatched !== b.unwatched) return b.unwatched - a.unwatched;
  return a.name.localeCompare(b.name);
}

function compareItems(
  a: SharedItem,
  b: SharedItem,
  sort: "newest" | "priority",
) {
  if (sort === "priority") {
    const rank = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
    if (rank !== 0) return rank;
  }
  return +new Date(b.created_at) - +new Date(a.created_at);
}

export function senderRows(
  queue: SharedItem[],
  viewer: Profile,
  partner: Profile | null,
): SenderSummary[] {
  const selfPending = queue.filter(
    (item) => item.mode === "save" && item.status === "pending",
  ).length;
  const people = new Map<string, SenderSummary>();
  for (const item of queue) {
    if (item.mode !== "share" || item.sender_id === viewer.id) continue;
    const current = people.get(item.sender_id) ?? {
      id: item.sender_id,
      display_name: item.sender_name || "Someone",
      kind: "person" as const,
      pending: 0,
    };
    if (item.status === "pending") current.pending += 1;
    people.set(item.sender_id, current);
  }
  if (partner && !people.has(partner.id)) {
    people.set(partner.id, {
      id: partner.id,
      display_name: partner.display_name,
      kind: "person",
      pending: 0,
    });
  }
  return [
    {
      id: viewer.id,
      display_name: viewer.display_name,
      kind: "self",
      pending: selfPending,
    },
    ...people.values(),
  ];
}

export function newestIncoming(queue: SharedItem[], viewerId: string) {
  return (
    queue.find(
      (item) =>
        item.mode === "share" &&
        item.status === "pending" &&
        item.sender_id !== viewerId,
    ) ?? null
  );
}

export function itemsForPriority(items: SharedItem[], priority: Priority) {
  return items
    .filter((item) => item.priority === priority)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}
