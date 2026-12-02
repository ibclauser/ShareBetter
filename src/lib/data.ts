import { sql } from "@/lib/db";
import { emptyCounts } from "@/lib/priorities";
import { detectSourceApp } from "@/lib/source-apps";
import type {
  AppBucket,
  Category,
  Priority,
  Profile,
  SharedItem,
} from "@/lib/types";

const DEMO_DAN = "demo:dan";
const DEMO_MELODY = "demo:melody";

export const DEMO_PROFILES = {
  dan: {
    id: DEMO_DAN,
    email: "dan@sharebetter.app",
    display_name: "Dan",
  },
  melody: {
    id: DEMO_MELODY,
    email: "melody@sharebetter.app",
    display_name: "Melody",
  },
} as const;

export type DemoPersona = keyof typeof DEMO_PROFILES;

let seeding: Promise<void> | null = null;

export async function ensureDemoWorld(): Promise<void> {
  seeding ??= seedDemoWorld().catch((error: unknown) => {
    seeding = null;
    throw error;
  });
  await seeding;
}

async function seedDemoWorld(): Promise<void> {
  const existing = await sql<{ id: string }>(
    "select id from profiles where id = $1 limit 1",
    [DEMO_DAN],
  );
  if (existing.length > 0) return;

  await sql(
    `insert into profiles (id, email, display_name) values
      ($1, $2, $3),
      ($4, $5, $6)`,
    [
      DEMO_DAN,
      DEMO_PROFILES.dan.email,
      DEMO_PROFILES.dan.display_name,
      DEMO_MELODY,
      DEMO_PROFILES.melody.email,
      DEMO_PROFILES.melody.display_name,
    ],
  );

  const pairs = await sql<{ id: string }>(
    `insert into pairs (user1_id, user2_id)
     values ($1, $2)
     returning id`,
    [DEMO_DAN, DEMO_MELODY],
  );
  const pairId = pairs[0].id;

  const categoryNames = [
    "Funny",
    "Homeschooling",
    "Recipes",
    "Pigs",
    "Chickens",
  ];
  const categoryIds: string[] = [];
  for (const [index, name] of categoryNames.entries()) {
    const rows = await sql<{ id: string }>(
      `insert into categories (pair_id, name, created_by, position)
       values ($1, $2, $3, $4)
       returning id`,
      [pairId, name, DEMO_DAN, index],
    );
    categoryIds.push(rows[0].id);
  }

  const seedItems: Array<{
    sender: string;
    recipient: string;
    url: string;
    title: string;
    source_app: string;
    category: number;
    priority: Priority;
    mode: "share" | "save";
  }> = [
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-rabbits",
      title: "Rabbit reel that made me laugh",
      source_app: "facebook",
      category: 0,
      priority: "high",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-pigs",
      title: "Pig pasture idea",
      source_app: "facebook",
      category: 3,
      priority: "now",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-funny-2",
      title: "Another funny one",
      source_app: "facebook",
      category: 0,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-chickens",
      title: "Chicken coop tip",
      source_app: "facebook",
      category: 4,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-low",
      title: "Whenever you have time",
      source_app: "facebook",
      category: 0,
      priority: "low",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.facebook.com/reel/demo-low-2",
      title: "Low priority scroll",
      source_app: "facebook",
      category: 1,
      priority: "low",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.instagram.com/reel/demo-homeschool",
      title: "Homeschool craft",
      source_app: "instagram",
      category: 1,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.instagram.com/reel/demo-recipe",
      title: "Quick dinner idea",
      source_app: "instagram",
      category: 2,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.instagram.com/reel/demo-funny",
      title: "IG funny",
      source_app: "instagram",
      category: 0,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.youtube.com/watch?v=demo-now",
      title: "Watch this tonight",
      source_app: "youtube",
      category: 0,
      priority: "now",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://www.pinterest.com/pin/demo-recipe",
      title: "Board-worthy recipe",
      source_app: "pinterest",
      category: 2,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_MELODY,
      url: "https://x.com/demo/status/1",
      title: "X thread worth a look",
      source_app: "x",
      category: 0,
      priority: "medium",
      mode: "share",
    },
    {
      sender: DEMO_MELODY,
      recipient: DEMO_DAN,
      url: "https://www.tiktok.com/@demo/video/1",
      title: "For Dan — funny farm clip",
      source_app: "tiktok",
      category: 0,
      priority: "high",
      mode: "share",
    },
    {
      sender: DEMO_DAN,
      recipient: DEMO_DAN,
      url: "https://www.youtube.com/watch?v=save-me",
      title: "Save for later — tractor review",
      source_app: "youtube",
      category: 3,
      priority: "low",
      mode: "save",
    },
  ];

  for (const item of seedItems) {
    await sql(
      `insert into shared_items
        (pair_id, sender_id, recipient_id, url, title, source_app, category_id, priority, status, mode)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)`,
      [
        pairId,
        item.sender,
        item.recipient,
        item.url,
        item.title,
        item.source_app,
        categoryIds[item.category],
        item.priority,
        item.mode,
      ],
    );
  }
}

export async function ensureProfile(viewer: {
  sub: string;
  email?: string;
  name?: string;
}): Promise<Profile> {
  await ensureDemoWorld();
  const rows = await sql<Profile>(
    "select * from profiles where id = $1 limit 1",
    [viewer.sub],
  );
  if (rows[0]) return rows[0];

  const display =
    viewer.name?.trim() ||
    viewer.email?.split("@")[0] ||
    "Friend";
  const inserted = await sql<Profile>(
    `insert into profiles (id, email, display_name)
     values ($1, $2, $3)
     returning *`,
    [viewer.sub, viewer.email ?? "", display],
  );
  return inserted[0];
}

export async function getProfile(id: string): Promise<Profile | null> {
  await ensureDemoWorld();
  const rows = await sql<Profile>(
    "select * from profiles where id = $1 limit 1",
    [id],
  );
  return rows[0] ?? null;
}

export async function getPairForUser(userId: string) {
  await ensureDemoWorld();
  const rows = await sql<{
    id: string;
    user1_id: string;
    user2_id: string;
  }>(
    `select * from pairs
     where user1_id = $1 or user2_id = $1
     order by created_at asc
     limit 1`,
    [userId],
  );
  return rows[0] ?? null;
}

export async function getPartner(
  userId: string,
): Promise<Profile | null> {
  const pair = await getPairForUser(userId);
  if (!pair) return null;
  const partnerId =
    pair.user1_id === userId ? pair.user2_id : pair.user1_id;
  return getProfile(partnerId);
}

export async function listContacts(userId: string): Promise<Profile[]> {
  const partner = await getPartner(userId);
  return partner ? [partner] : [];
}

export async function listCategories(userId: string): Promise<Category[]> {
  const pair = await getPairForUser(userId);
  if (!pair) return [];
  return sql<Category>(
    `select * from categories
     where pair_id = $1
     order by position asc, created_at asc`,
    [pair.id],
  );
}

export async function addCategory(
  userId: string,
  name: string,
): Promise<Category> {
  const pair = await getPairForUser(userId);
  if (!pair) throw new Error("No pair connected yet");
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Category name required");
  const max = await sql<{ max: number | null }>(
    "select max(position) as max from categories where pair_id = $1",
    [pair.id],
  );
  const position = (max[0]?.max ?? -1) + 1;
  const rows = await sql<Category>(
    `insert into categories (pair_id, name, created_by, position)
     values ($1, $2, $3, $4)
     returning *`,
    [pair.id, trimmed, userId, position],
  );
  return rows[0];
}

export async function createItem(input: {
  senderId: string;
  recipientId: string | null;
  url: string;
  title?: string;
  categoryId: string | null;
  priority: Priority;
  mode: "share" | "save";
  sourceApp?: string;
}): Promise<SharedItem> {
  await ensureDemoWorld();
  const pair = await getPairForUser(input.senderId);
  const sourceApp = input.sourceApp || detectSourceApp(input.url);
  const recipientId =
    input.mode === "save" ? input.senderId : input.recipientId;
  if (!recipientId) throw new Error("Recipient required");

  const rows = await sql<SharedItem>(
    `insert into shared_items
      (pair_id, sender_id, recipient_id, url, title, source_app, category_id, priority, status, mode)
     values ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)
     returning *`,
    [
      pair?.id ?? null,
      input.senderId,
      recipientId,
      input.url,
      input.title?.trim() || guessTitle(input.url),
      sourceApp,
      input.categoryId,
      input.priority,
      input.mode,
    ],
  );
  return rows[0];
}

function guessTitle(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Shared item";
  }
}

export async function listInbox(
  userId: string,
  opts: { mode?: "share" | "save" | "all"; status?: "pending" | "done" | "all" } = {},
): Promise<SharedItem[]> {
  await ensureDemoWorld();
  const mode = opts.mode ?? "share";
  const status = opts.status ?? "pending";

  const params: unknown[] = [userId];
  let where = "recipient_id = $1";
  if (mode === "save") {
    where = "sender_id = $1 and mode = 'save'";
  } else if (mode === "share") {
    where = "recipient_id = $1 and mode = 'share'";
  } else {
    where = "(recipient_id = $1 or (sender_id = $1 and mode = 'save'))";
  }
  if (status !== "all") {
    params.push(status);
    where += ` and status = $${params.length}`;
  }

  return sql<SharedItem>(
    `select i.*, c.name as category_name, p.display_name as sender_name
     from shared_items i
     left join categories c on c.id = i.category_id
     left join profiles p on p.id = i.sender_id
     where ${where}
     order by
       case i.priority
         when 'now' then 0
         when 'high' then 1
         when 'medium' then 2
         else 3
       end,
       i.created_at desc`,
    params,
  );
}

export async function getItem(
  id: string,
  userId: string,
): Promise<SharedItem | null> {
  await ensureDemoWorld();
  const rows = await sql<SharedItem>(
    `select i.*, c.name as category_name, p.display_name as sender_name
     from shared_items i
     left join categories c on c.id = i.category_id
     left join profiles p on p.id = i.sender_id
     where i.id = $1
       and (i.recipient_id = $2 or i.sender_id = $2)
     limit 1`,
    [id, userId],
  );
  return rows[0] ?? null;
}

export async function markItemDone(
  id: string,
  userId: string,
): Promise<SharedItem | null> {
  const rows = await sql<SharedItem>(
    `update shared_items
     set status = 'done', completed_at = now()
     where id = $1
       and (recipient_id = $2 or sender_id = $2)
     returning *`,
    [id, userId],
  );
  return rows[0] ?? null;
}

export function bucketByApp(items: SharedItem[]): AppBucket[] {
  const map = new Map<string, AppBucket>();
  for (const item of items) {
    const key = item.source_app || "link";
    let bucket = map.get(key);
    if (!bucket) {
      bucket = { source_app: key, counts: emptyCounts(), total: 0 };
      map.set(key, bucket);
    }
    bucket.counts[item.priority] += 1;
    bucket.total += 1;
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}
