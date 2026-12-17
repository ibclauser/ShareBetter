import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { normalizeShareUrl } from "@/lib/embed";
import { notifyNewShare } from "@/lib/push";
import { isPriority } from "@/lib/priorities";
import { detectSourceApp } from "@/lib/source-apps";
import { guessThumbnail, lookupThumbnail } from "@/lib/thumbnails";
import type {
  Category,
  Priority,
  Profile,
  SharedItem,
} from "@/lib/types";

const DEMO_DAN = "demo:dan";
const DEMO_MELODY = "demo:melody";
const STARTERS = ["Funny", "Homeschooling", "Recipes", "Pigs", "Chickens"];
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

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

const ITEM_SELECT = `
  select i.*,
         c.name as category_name,
         p.display_name as sender_name,
         o.display_name as original_sender_name
  from shared_items i
  left join categories c on c.id = i.category_id
  left join profiles p on p.id = i.sender_id
  left join profiles o on o.id = i.original_sender_id
`;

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

  const categoryIds: string[] = [];
  for (const [index, name] of STARTERS.entries()) {
    const rows = await sql<{ id: string }>(
      `insert into categories (pair_id, owner_id, name, created_by, position)
       values ($1, $2, $3, $4, $5)
       returning id`,
      [pairId, DEMO_DAN, name, DEMO_DAN, index],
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
      priority: "immediate",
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
      url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
      title: "Watch this tonight",
      source_app: "youtube",
      category: 0,
      priority: "immediate",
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
      url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
      title: "Save for later — big buck bunny",
      source_app: "youtube",
      category: 3,
      priority: "low",
      mode: "save",
    },
  ];

  for (const item of seedItems) {
    await sql(
      `insert into shared_items
        (pair_id, sender_id, recipient_id, original_sender_id, url, title, thumbnail_url, source_app, category_id, priority, status, mode)
       values ($1, $2, $3, $2, $4, $5, $6, $7, $8, $9, 'pending', $10)`,
      [
        pairId,
        item.sender,
        item.recipient,
        item.url,
        item.title,
        guessThumbnail(item.url),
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
    viewer.name?.trim() || viewer.email?.split("@")[0] || "Friend";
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

export async function findProfileByEmail(email: string): Promise<Profile | null> {
  await ensureDemoWorld();
  const rows = await sql<Profile>(
    "select * from profiles where lower(email) = $1 limit 1",
    [email.trim().toLowerCase()],
  );
  return rows[0] ?? null;
}

export async function createProfile(input: {
  email: string;
  displayName: string;
}): Promise<Profile> {
  await ensureDemoWorld();
  const email = input.email.trim().toLowerCase();
  const id = crypto.randomUUID();
  try {
    const inserted = await sql<Profile>(
      `insert into profiles (id, email, display_name)
       values ($1, $2, $3)
       returning *`,
      [id, email, input.displayName.trim() || email.split("@")[0] || "Friend"],
    );
    return inserted[0];
  } catch {
    const existing = await findProfileByEmail(email);
    if (existing) return existing;
    throw new Error("Could not create that account");
  }
}

export async function updateDisplayName(id: string, name: string): Promise<Profile> {
  const rows = await sql<Profile>(
    `update profiles set display_name = $2 where id = $1 returning *`,
    [id, name.trim().slice(0, 40)],
  );
  return rows[0];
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

export async function getPartner(userId: string): Promise<Profile | null> {
  const pair = await getPairForUser(userId);
  if (!pair) return null;
  const partnerId = pair.user1_id === userId ? pair.user2_id : pair.user1_id;
  return getProfile(partnerId);
}

export async function listContacts(userId: string): Promise<Profile[]> {
  const partner = await getPartner(userId);
  return partner ? [partner] : [];
}

export async function listCategories(userId: string): Promise<Category[]> {
  const pair = await getPairForUser(userId);
  return sql<Category>(
    `select * from categories
     where ($1::uuid is not null and pair_id = $1::uuid)
        or ($1::uuid is null and owner_id = $2)
     order by position asc, created_at asc`,
    [pair?.id ?? null, userId],
  );
}

export async function ensureStarterCategories(userId: string): Promise<Category[]> {
  const current = await listCategories(userId);
  if (current.length > 0) return current;
  const pair = await getPairForUser(userId);
  await insertStarters(pair?.id ?? null, userId);
  return listCategories(userId);
}

export async function addCategory(userId: string, name: string): Promise<Category> {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) throw new Error("Category name required");
  const existing = await listCategories(userId);
  const match = existing.find(
    (category) => category.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (match) return match;

  const pair = await getPairForUser(userId);
  const position =
    existing.reduce((max, category) => Math.max(max, category.position), -1) + 1;
  const rows = await sql<Category>(
    `insert into categories (pair_id, owner_id, name, created_by, position)
     values ($1, $2, $3, $4, $5)
     returning *`,
    [pair?.id ?? null, userId, trimmed, userId, position],
  );
  return rows[0];
}

export async function createInvite(userId: string): Promise<string> {
  if (await getPairForUser(userId)) {
    throw new Error("You're already paired");
  }
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = makeInviteCode();
    try {
      await sql(
        `insert into invites (code, created_by, expires_at)
         values ($1, $2, now() + interval '7 days')`,
        [code, userId],
      );
      return code;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }
  throw new Error("Could not create an invite. Try again.");
}

export async function getInvite(code: string) {
  await ensureDemoWorld();
  const cleaned = code.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!cleaned) return null;
  const rows = await sql<{
    code: string;
    created_by: string;
    accepted_by: string | null;
    expires_at: string;
    creator_name: string;
  }>(
    `select i.code, i.created_by, i.accepted_by, i.expires_at,
            p.display_name as creator_name
     from invites i
     join profiles p on p.id = i.created_by
     where i.code = $1
     limit 1`,
    [cleaned],
  );
  return rows[0] ?? null;
}

export async function acceptInvite(userId: string, code: string): Promise<string> {
  const invite = await getInvite(code);
  if (!invite) throw new Error("That invite code wasn't found");
  if (invite.accepted_by) throw new Error("That invite was already used");
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    throw new Error("That invite expired. Ask for a new one.");
  }
  if (invite.created_by === userId) throw new Error("That's your own invite");
  if ((await getPairForUser(userId)) || (await getPairForUser(invite.created_by))) {
    throw new Error("One of you is already paired");
  }

  const claimed = await sql<{ code: string }>(
    `update invites
     set accepted_by = $2, accepted_at = now()
     where code = $1
       and accepted_by is null
       and expires_at > now()
       and created_by <> $2
     returning code`,
    [invite.code, userId],
  );
  if (!claimed[0]) throw new Error("That invite was already used");

  try {
    const pairs = await sql<{ id: string }>(
      `insert into pairs (user1_id, user2_id) values ($1, $2) returning id`,
      [invite.created_by, userId],
    );
    const pairId = pairs[0].id;
    await attachPersonalCategories(pairId, invite.created_by, userId);
    const present = await sql<{ id: string }>(
      "select id from categories where pair_id = $1 limit 1",
      [pairId],
    );
    if (present.length === 0) await insertStarters(pairId, userId);
    await sql(`update invites set pair_id = $2 where code = $1`, [invite.code, pairId]);
    return pairId;
  } catch (error) {
    await sql(
      `update invites set accepted_by = null, accepted_at = null, pair_id = null where code = $1`,
      [invite.code],
    );
    throw error;
  }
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
  note?: string;
  thumbnailUrl?: string;
}): Promise<SharedItem> {
  await ensureDemoWorld();
  const url = normalizeShareUrl(input.url);
  if (!url) throw new Error("Paste a link first");
  if (!isPriority(input.priority)) throw new Error("Pick a priority");

  const mode = input.mode === "save" ? "save" : "share";
  let recipientId = input.recipientId;
  if (mode === "save") {
    recipientId = input.senderId;
  } else {
    const partner = await getPartner(input.senderId);
    if (!partner || partner.id !== recipientId) {
      throw new Error("Choose yourself or the person you're paired with");
    }
  }
  if (!recipientId) throw new Error("Choose who this is for");

  if (input.categoryId) {
    const categories = await listCategories(input.senderId);
    if (!categories.some((category) => category.id === input.categoryId)) {
      throw new Error("That category isn't on your list");
    }
  }

  const pair = await getPairForUser(input.senderId);
  const sourceApp = input.sourceApp || detectSourceApp(url);
  const note = (input.note ?? "").trim().slice(0, 280);
  let thumbnail = input.thumbnailUrl ?? "";
  if (input.thumbnailUrl === undefined) {
    try {
      thumbnail = await lookupThumbnail(url);
    } catch {
      thumbnail = guessThumbnail(url);
    }
  }
  const rows = await sql<SharedItem>(
    `insert into shared_items
      (pair_id, sender_id, recipient_id, original_sender_id, url, title, thumbnail_url,
       source_app, category_id, priority, status, mode, note)
     values ($1, $2, $3, $2, $4, $5, $6, $7, $8, $9, 'pending', $10, $11)
     returning *`,
    [
      pair?.id ?? null,
      input.senderId,
      recipientId,
      url,
      input.title?.trim() || guessTitle(url),
      thumbnail,
      sourceApp,
      input.categoryId,
      input.priority,
      mode,
      note,
    ],
  );
  const item = rows[0];

  if (mode === "share" && recipientId !== input.senderId) {
    try {
      const sender = await getProfile(input.senderId);
      await notifyNewShare({
        recipientId,
        senderName: sender?.display_name || "Someone",
        sourceApp,
        priority: input.priority,
        itemId: item.id,
      });
    } catch (error) {
      console.error("[ShareBetter] notify failed", error);
    }
  }
  return item;
}

export async function forwardSavedItem(itemId: string, userId: string): Promise<SharedItem> {
  const item = await getItem(itemId, userId);
  if (!item || item.mode !== "save" || item.recipient_id !== userId) {
    throw new Error("That saved item wasn't found");
  }
  const partner = await getPartner(userId);
  if (!partner) throw new Error("Pair with your partner before sending");
  const categories = await listCategories(userId);
  const categoryId = categories.some((category) => category.id === item.category_id)
    ? item.category_id
    : null;
  return createItem({
    senderId: userId,
    recipientId: partner.id,
    url: item.url,
    title: item.title,
    categoryId,
    priority: item.priority,
    mode: "share",
    sourceApp: item.source_app,
    thumbnailUrl: item.thumbnail_url,
  });
}

export async function listQueue(userId: string): Promise<SharedItem[]> {
  await ensureDemoWorld();
  return sql<SharedItem>(
    `${ITEM_SELECT}
     where i.recipient_id = $1
     order by i.created_at desc`,
    [userId],
  );
}

export async function listInbox(
  userId: string,
  opts: { mode?: "share" | "save" | "all"; status?: "pending" | "done" | "all" } = {},
): Promise<SharedItem[]> {
  const mode = opts.mode ?? "share";
  const status = opts.status ?? "pending";
  const items = await listQueue(userId);
  return items.filter((item) => {
    if (mode === "save" && item.mode !== "save") return false;
    if (mode === "share" && item.mode !== "share") return false;
    if (status !== "all" && item.status !== status) return false;
    return true;
  });
}

export async function getItem(id: string, userId: string): Promise<SharedItem | null> {
  await ensureDemoWorld();
  const rows = await sql<SharedItem>(
    `${ITEM_SELECT}
     where i.id = $1
       and (i.recipient_id = $2 or i.sender_id = $2)
     limit 1`,
    [id, userId],
  );
  return rows[0] ?? null;
}

export async function markItemDone(id: string, userId: string): Promise<SharedItem | null> {
  const rows = await sql<SharedItem>(
    `update shared_items
     set status = 'done', completed_at = coalesce(completed_at, now())
     where id = $1 and recipient_id = $2
     returning *`,
    [id, userId],
  );
  if (!rows[0]) return null;
  return getItem(id, userId);
}

function guessTitle(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Shared item";
  }
}

function makeInviteCode() {
  const bytes = randomBytes(6);
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += INVITE_ALPHABET[bytes[index] % INVITE_ALPHABET.length];
  }
  return code;
}

async function insertStarters(pairId: string | null, userId: string) {
  for (const [index, name] of STARTERS.entries()) {
    await sql(
      `insert into categories (pair_id, owner_id, name, created_by, position)
       values ($1, $2, $3, $4, $5)`,
      [pairId, userId, name, userId, index],
    );
  }
}

async function attachPersonalCategories(pairId: string, userA: string, userB: string) {
  await sql(
    `update categories
     set pair_id = $1
     where pair_id is null and owner_id in ($2, $3)`,
    [pairId, userA, userB],
  );
  const cats = await sql<{ id: string; name: string; created_at: string }>(
    `select id, name, created_at
     from categories
     where pair_id = $1
     order by created_at asc`,
    [pairId],
  );
  const seen = new Map<string, string>();
  for (const category of cats) {
    const key = category.name.trim().toLowerCase();
    const keep = seen.get(key);
    if (!keep) {
      seen.set(key, category.id);
      continue;
    }
    await sql(`update shared_items set category_id = $1 where category_id = $2`, [
      keep,
      category.id,
    ]);
    await sql(`delete from categories where id = $1`, [category.id]);
  }
}
