import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { normalizeShareUrl } from "../src/lib/embed";
import { bucketByApp, itemsForPriority, senderRows } from "../src/lib/ordering";
import {
  defaultRecipientId,
  errorFromResponse,
  firstName,
  isIncomingShare,
  isSaveForSelf,
} from "../src/lib/share-target";
import { detectSourceApp } from "../src/lib/source-apps";
import type { Profile, SharedItem } from "../src/lib/types";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const FACEBOOK_SHARE = "https://www.facebook.com/share/v/1CZHiQUCpD/?mibextid=wwXIfr";
const FACEBOOK_REEL = "https://www.facebook.com/reel/99887766";

function person(id: string, displayName: string): Profile {
  return {
    id,
    email: `${id}@example.com`,
    phone: "",
    display_name: displayName,
    avatar_url: "",
    created_at: "2026-12-15T00:00:00.000Z",
  };
}

function item(
  partial: Partial<SharedItem> &
    Pick<SharedItem, "id" | "mode" | "sender_id" | "priority" | "status">,
): SharedItem {
  return {
    pair_id: null,
    recipient_id: null,
    original_sender_id: null,
    url: FACEBOOK_SHARE,
    title: "",
    thumbnail_url: "",
    source_app: "facebook",
    category_id: null,
    note: "",
    created_at: "2026-12-15T00:00:00.000Z",
    completed_at: null,
    ...partial,
  };
}

async function checkUrlsAndRouting() {
  for (const raw of [
    FACEBOOK_SHARE,
    "https://www.facebook.com/share/r/AbCdEf123/?mibextid=wwXIfr",
    FACEBOOK_REEL,
    "https://fb.watch/abc123/",
  ]) {
    const url = normalizeShareUrl(raw);
    assert(url.startsWith("https://"), `scheme for ${raw}`);
    assert(detectSourceApp(url) === "facebook", `source for ${raw}`);
  }

  const pasted = normalizeShareUrl(`Look at this ${FACEBOOK_SHARE}`);
  assert(pasted.includes("/share/v/1CZHiQUCpD"), "paste should keep the facebook share path");

  const encoded = normalizeShareUrl(encodeURIComponent(FACEBOOK_SHARE));
  assert(encoded.includes("/share/v/1CZHiQUCpD"), "encoded shortcut url should decode");

  assert(defaultRecipientId("melody", "dan") === "dan", "paired share opens addressed to the partner");
  assert(defaultRecipientId("melody", null) === "melody", "unpaired share saves for yourself");
  assert(defaultRecipientId("melody", "") === "melody", "blank partner saves for yourself");
  assert(isSaveForSelf("melody", "melody"), "own id is a save");
  assert(!isSaveForSelf("melody", "dan"), "partner id is a send");
  assert(firstName("Melody Clauser") === "Melody", "first name");

  for (const priority of ["immediate", "high", "medium", "low"] as const) {
    assert(
      isIncomingShare(
        { mode: "share", sender_id: "melody", recipient_id: "dan", priority },
        "dan",
      ),
      `${priority} shares are incoming`,
    );
  }
  assert(
    !isIncomingShare(
      { mode: "save", sender_id: "melody", recipient_id: "melody", priority: "low" },
      "dan",
    ),
    "a save does not arrive for the partner",
  );

  const dan = person("dan", "Dan");
  const melody = person("melody", "Melody");
  const lowShare = item({
    id: "low",
    mode: "share",
    sender_id: "melody",
    recipient_id: "dan",
    priority: "low",
    status: "pending",
    sender_name: "Melody",
  });
  const ownSave = item({
    id: "save",
    mode: "save",
    sender_id: "dan",
    recipient_id: "dan",
    priority: "low",
    status: "pending",
  });
  const rows = senderRows([lowShare, ownSave], dan, melody);
  assert(rows.find((row) => row.id === "melody")?.pending === 1, "low share counts on the home row");
  assert(rows.find((row) => row.kind === "self")?.pending === 1, "save counts on your own row");
  assert(itemsForPriority([lowShare], "low").length === 1, "low row keeps the share");
  assert(bucketByApp([lowShare])[0]?.counts.low === 1, "low circle counts the share");

  const html = new Response("<html>nope</html>", { status: 500 });
  assert(
    (await errorFromResponse(html, "Could not save that. Try again.")) ===
      "Could not save that. Try again.",
    "non-json failures still produce a message",
  );
  const json = new Response(JSON.stringify({ error: "That category isn't on your list" }), {
    status: 400,
  });
  assert(
    (await errorFromResponse(json, "fallback")) === "That category isn't on your list",
    "server error text is shown",
  );
}

async function checkDelivery() {
  const dir = await mkdtemp(path.join(tmpdir(), "sb-share-"));
  process.env.SB_DATA_DIR = dir;
  for (const key of [
    "DATABASE_URL",
    "POSTGRES_URL",
    "POSTGRES_URL_NON_POOLING",
    "DATABASE_URL_UNPOOLED",
  ]) {
    delete process.env[key];
  }

  try {
    const { sql } = await import("../src/lib/db");
    const { addCategory, createItem, createProfile, forwardSavedItem, listCategories, listQueue } =
      await import("../src/lib/data");

    const melody = await createProfile({
      email: "melody.case@example.com",
      displayName: "Melody Clauser",
    });
    const dan = await createProfile({
      email: "dan.case@example.com",
      displayName: "Dan Clauser",
    });
    await sql(`insert into pairs (user1_id, user2_id) values ($1, $2)`, [melody.id, dan.id]);

    const pigs = await addCategory(melody.id, "Pasture pigs");
    const danCategories = await listCategories(dan.id);
    assert(
      danCategories.some((category) => category.id === pigs.id),
      "a category Melody creates is on Dan's list",
    );
    const coop = await addCategory(dan.id, "Coop notes");
    const melodyCategories = await listCategories(melody.id);
    assert(
      melodyCategories.some((category) => category.id === coop.id),
      "a category Dan creates is on Melody's list",
    );

    const shared = await createItem({
      senderId: melody.id,
      recipientId: dan.id,
      url: FACEBOOK_SHARE,
      title: "Pigs in the pasture",
      categoryId: pigs.id,
      priority: "low",
      mode: "share",
    });
    assert(shared.mode === "share", "share mode is stored");
    assert(shared.priority === "low", "low priority is stored");
    assert(shared.recipient_id === dan.id, "the share is addressed to Dan");
    assert(shared.url.includes("/share/v/1CZHiQUCpD"), "the facebook share url is stored");
    assert(shared.source_app === "facebook", "facebook is the source");

    const savedByMistake = await createItem({
      senderId: melody.id,
      recipientId: dan.id,
      url: "https://www.facebook.com/share/r/kept-for-melody",
      title: "Second pig video",
      categoryId: pigs.id,
      priority: "low",
      mode: "save",
      thumbnailUrl: "",
    });

    const before = await listQueue(dan.id);
    assert(
      before.some(
        (entry) =>
          entry.id === shared.id &&
          entry.priority === "low" &&
          entry.category_name === "Pasture pigs" &&
          isIncomingShare(entry, dan.id),
      ),
      "Dan's queue includes the low-priority share in Melody's category",
    );
    assert(
      !before.some((entry) => entry.id === savedByMistake.id),
      "a save stays out of Dan's queue",
    );
    const melodyLibrary = await listQueue(melody.id);
    assert(
      melodyLibrary.some((entry) => entry.id === savedByMistake.id && entry.mode === "save"),
      "the save lands in Melody's library",
    );

    let forwardRejected = false;
    try {
      await forwardSavedItem(shared.id, melody.id);
    } catch {
      forwardRejected = true;
    }
    assert(forwardRejected, "only a saved item can be sent on");

    const forwarded = await forwardSavedItem(savedByMistake.id, melody.id);
    assert(forwarded.mode === "share", "forward creates a share");
    assert(forwarded.priority === "low", "forward keeps low priority");
    assert(forwarded.recipient_id === dan.id, "forward is addressed to Dan");
    assert(forwarded.title === "Second pig video", "forward keeps the title");

    const after = await listQueue(dan.id);
    assert(
      after.some((entry) => entry.id === forwarded.id && entry.category_name === "Pasture pigs"),
      "Dan sees the item Melody sent on from her library",
    );
    const libraryAfter = await listQueue(melody.id);
    assert(
      libraryAfter.some((entry) => entry.id === savedByMistake.id && entry.mode === "save"),
      "sending it on leaves the original in Melody's library",
    );

    const usingDansCategory = await createItem({
      senderId: melody.id,
      recipientId: dan.id,
      url: FACEBOOK_REEL,
      categoryId: coop.id,
      priority: "low",
      mode: "share",
      thumbnailUrl: "",
    });
    const withCoop = (await listQueue(dan.id)).find((entry) => entry.id === usingDansCategory.id);
    assert(withCoop?.category_name === "Coop notes", "Dan's category stays attached on Melody's share");
    assert(withCoop?.priority === "low", "that share is still low priority");
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

checkUrlsAndRouting()
  .then(() => checkDelivery())
  .then(() => {
    console.log("share delivery checks passed");
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
