const required = [
  ["EXPO_TOKEN", "Expo access token"],
  ["EXPO_ACCOUNT", "Expo username"],
  ["ASC_KEY_P8", "App Store Connect API key (.p8 file)"],
  ["EXPO_ASC_KEY_ID", "App Store Connect Key ID"],
  ["EXPO_ASC_ISSUER_ID", "App Store Connect Issuer ID"],
];

const missing = required.filter(([name]) => !process.env[name]?.trim());
if (missing.length > 0) {
  console.error("These GitHub Actions secrets are missing or empty:");
  for (const [name, label] of missing) console.error(`  - ${name} (${label})`);
  console.error("Add them under the repo Settings → Secrets and variables → Actions, then run this again.");
  process.exit(1);
}

const key = process.env.ASC_KEY_P8.replaceAll("\\n", "\n");
if (!key.includes("BEGIN PRIVATE KEY") || !key.includes("END PRIVATE KEY")) {
  console.error(
    "ASC_KEY_P8 does not look like the .p8 file Apple downloaded. Paste the whole file, including the BEGIN PRIVATE KEY and END PRIVATE KEY lines.",
  );
  process.exit(1);
}
if (!/^[A-Z0-9]{10}$/.test(process.env.EXPO_ASC_KEY_ID.trim())) {
  console.error("EXPO_ASC_KEY_ID should be the 10-character Key ID shown next to the API key.");
  process.exit(1);
}
if (
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    process.env.EXPO_ASC_ISSUER_ID.trim(),
  )
) {
  console.error("EXPO_ASC_ISSUER_ID should be the Issuer ID at the top of the App Store Connect API page.");
  process.exit(1);
}

console.log("GitHub secrets are present.");
