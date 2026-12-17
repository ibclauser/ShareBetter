import { createSign, createVerify, generateKeyPairSync, randomBytes } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBranding } from "./branding.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function normalizePem(raw) {
  let text = String(raw ?? "").trim();
  text = text.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  if (text.includes("\\n")) text = text.replaceAll("\\n", "\n");
  if (!text.endsWith("\n")) text += "\n";
  return text;
}

function base64url(value) {
  return Buffer.from(value).toString("base64url");
}

function derToRaw(der) {
  let offset = 2;
  if (der[1] & 0x80) offset = 2 + (der[1] & 0x7f);
  if (der[offset] !== 0x02) throw new Error("Could not read the Apple key signature.");
  const rLength = der[offset + 1];
  let r = der.subarray(offset + 2, offset + 2 + rLength);
  offset += 2 + rLength;
  if (der[offset] !== 0x02) throw new Error("Could not read the Apple key signature.");
  const sLength = der[offset + 1];
  let s = der.subarray(offset + 2, offset + 2 + sLength);
  r = trimInteger(r);
  s = trimInteger(s);
  if (r.length > 32 || s.length > 32) throw new Error("Apple key signature is the wrong size.");
  const raw = Buffer.alloc(64);
  r.copy(raw, 32 - r.length);
  s.copy(raw, 64 - s.length);
  return raw;
}

function trimInteger(buffer) {
  let index = 0;
  while (index < buffer.length - 1 && buffer[index] === 0) index += 1;
  return buffer.subarray(index);
}

export function signEs256(pem, signingInput) {
  const signer = createSign("SHA256");
  signer.update(signingInput);
  signer.end();
  return derToRaw(signer.sign(pem));
}

export function appleJwt({ keyId, issuerId, pem, now = Math.floor(Date.now() / 1000) }) {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: issuerId,
      iat: now,
      exp: now + 15 * 60,
      aud: "appstoreconnect-v1",
    }),
  );
  const signingInput = `${header}.${payload}`;
  return `${signingInput}.${base64url(signEs256(pem, signingInput))}`;
}

function rawToDer(raw) {
  const integer = (buf) => {
    let start = 0;
    while (start < buf.length - 1 && buf[start] === 0) start += 1;
    let body = buf.subarray(start);
    if (body[0] & 0x80) body = Buffer.concat([Buffer.from([0]), body]);
    return Buffer.concat([Buffer.from([0x02, body.length]), body]);
  };
  const body = Buffer.concat([integer(raw.subarray(0, 32)), integer(raw.subarray(32))]);
  if (body.length > 127) throw new Error("signature is unexpectedly long");
  return Buffer.concat([Buffer.from([0x30, body.length]), body]);
}

export function selfTest() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" });
  const input = `test.${randomBytes(8).toString("hex")}`;
  const raw = signEs256(pem, input);
  if (raw.length !== 64) throw new Error("signature is not 64 bytes");
  const verifier = createVerify("SHA256");
  verifier.update(input);
  verifier.end();
  if (!verifier.verify(pem, rawToDer(raw))) throw new Error("signature did not verify");
  const token = appleJwt({
    keyId: "KEYID12345",
    issuerId: "00000000-0000-4000-8000-000000000000",
    pem: String(pem),
    now: 1_700_000_000,
  });
  const [header, payload, signature] = token.split(".");
  const headerJson = JSON.parse(Buffer.from(header, "base64url").toString());
  const payloadJson = JSON.parse(Buffer.from(payload, "base64url").toString());
  if (headerJson.alg !== "ES256" || headerJson.kid !== "KEYID12345") {
    throw new Error("JWT header is wrong");
  }
  if (payloadJson.aud !== "appstoreconnect-v1" || payloadJson.exp !== payloadJson.iat + 900) {
    throw new Error("JWT payload is wrong");
  }
  if (Buffer.from(signature, "base64url").length !== 64) throw new Error("JWT signature is wrong");
  console.log("Apple API token self-test passed.");
}

function credentials() {
  const path = process.env.ASC_KEY_PATH;
  const inline = process.env.ASC_KEY_P8;
  const pem = normalizePem(path ? readFileSync(path, "utf8") : inline);
  if (!pem.includes("BEGIN PRIVATE KEY")) {
    throw new Error("The App Store Connect key is missing its BEGIN PRIVATE KEY line.");
  }
  const keyId = process.env.EXPO_ASC_KEY_ID?.trim();
  const issuerId = process.env.EXPO_ASC_ISSUER_ID?.trim();
  if (!keyId || !issuerId) throw new Error("EXPO_ASC_KEY_ID and EXPO_ASC_ISSUER_ID are required.");
  return { pem, keyId, issuerId };
}

async function apple(pathname, { method = "GET", body } = {}) {
  const { pem, keyId, issuerId } = credentials();
  const response = await fetch(`https://api.appstoreconnect.apple.com${pathname}`, {
    method,
    headers: {
      Authorization: `Bearer ${appleJwt({ keyId, issuerId, pem })}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const json = text ? JSON.parse(text) : {};
  return { status: response.status, json };
}

function appleError(json) {
  const errors = Array.isArray(json.errors) ? json.errors : [];
  return errors.map((error) => error.detail || error.title).filter(Boolean).join(" ");
}

function isDuplicate(status, json) {
  if (status === 409) return true;
  const blob = JSON.stringify(json);
  return /DUPLICATE|already exists|already been taken/i.test(blob);
}

async function findBundleId(identifier) {
  const query = new URLSearchParams({ "filter[identifier]": identifier });
  const { status, json } = await apple(`/v1/bundleIds?${query}`);
  if (status !== 200) {
    throw new Error(appleError(json) || `Could not look up bundle ID (${status}).`);
  }
  return json.data?.[0] ?? null;
}

async function ensureBundleId(identifier, name) {
  const existing = await findBundleId(identifier);
  if (existing) return existing.id;
  const { status, json } = await apple("/v1/bundleIds", {
    method: "POST",
    body: {
      data: {
        type: "bundleIds",
        attributes: { identifier, name, platform: "IOS" },
      },
    },
  });
  if (status === 201) return json.data.id;
  if (isDuplicate(status, json)) {
    const again = await findBundleId(identifier);
    if (again) return again.id;
  }
  throw new Error(appleError(json) || `Could not register bundle ID ${identifier} (${status}).`);
}

async function enableAppGroups(bundleIdResource) {
  const { status, json } = await apple("/v1/bundleIdCapabilities", {
    method: "POST",
    body: {
      data: {
        type: "bundleIdCapabilities",
        attributes: { capabilityType: "APP_GROUPS" },
        relationships: {
          bundleId: { data: { type: "bundleIds", id: bundleIdResource } },
        },
      },
    },
  });
  if (status === 201 || status === 200 || isDuplicate(status, json)) return;
  console.warn(
    `App Groups capability was not added automatically (${status}). ${appleError(json)} The build can still turn it on.`,
  );
}

export async function findAppId(bundleIdentifier) {
  const query = new URLSearchParams({ "filter[bundleId]": bundleIdentifier });
  const { status, json } = await apple(`/v1/apps?${query}`);
  if (status === 403) {
    throw new Error(
      "Apple refused this API key. It has to be a Team key with Admin access, created by the Account Holder. An Individual key cannot set up the app.",
    );
  }
  if (status !== 200) {
    throw new Error(appleError(json) || `Could not look up the App Store app (${status}).`);
  }
  return json.data?.[0]?.id ?? null;
}

async function register() {
  const brand = loadBranding({ requireTeam: true });
  const appBundle = await ensureBundleId(brand.bundleIdentifier, brand.name);
  const shareBundle = await ensureBundleId(
    brand.extensionBundleIdentifier,
    `${brand.name} Share`,
  );
  await enableAppGroups(appBundle);
  await enableAppGroups(shareBundle);
  const appStoreAppId = await findAppId(brand.bundleIdentifier);
  console.log(
    JSON.stringify({
      bundleIdentifier: brand.bundleIdentifier,
      extensionBundleIdentifier: brand.extensionBundleIdentifier,
      appStoreAppId,
    }),
  );
}

function writeSubmitConfig(appStoreAppId) {
  const brand = loadBranding({ requireTeam: true });
  const keyPath = process.env.ASC_KEY_PATH;
  if (!keyPath) throw new Error("ASC_KEY_PATH is required to prepare the TestFlight upload.");
  const easPath = join(root, "eas.json");
  const eas = JSON.parse(readFileSync(easPath, "utf8"));
  eas.submit ??= {};
  eas.submit.production ??= {};
  eas.submit.production.ios = {
    ascAppId: appStoreAppId,
    appleTeamId: brand.appleTeamId,
    ascApiKeyPath: keyPath,
    ascApiKeyId: process.env.EXPO_ASC_KEY_ID.trim(),
    ascApiKeyIssuerId: process.env.EXPO_ASC_ISSUER_ID.trim(),
  };
  writeFileSync(easPath, `${JSON.stringify(eas, null, 2)}\n`);
}

const isMain =
  process.argv[1] &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  const command = process.argv[2];
  if (command === "self-test") {
    selfTest();
  } else if (command === "register") {
    await register();
  } else if (command === "app-id") {
    const brand = loadBranding({ requireTeam: true });
    const appStoreAppId = await findAppId(brand.bundleIdentifier);
    console.log(appStoreAppId ?? "missing");
  } else if (command === "write-submit") {
    const appStoreAppId = process.argv[3];
    if (!appStoreAppId || appStoreAppId === "missing") {
      throw new Error("No App Store app id to write.");
    }
    writeSubmitConfig(appStoreAppId);
    console.log(`Prepared TestFlight upload for app ${appStoreAppId}.`);
  } else {
    console.error("Usage: node scripts/asc.mjs self-test|register|app-id|write-submit <app-id>");
    process.exit(1);
  }
}
