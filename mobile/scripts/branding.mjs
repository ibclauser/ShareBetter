import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadBranding(options = {}) {
  const branding = JSON.parse(readFileSync(join(root, "branding.json"), "utf8"));
  const name = String(branding.name ?? "").trim();
  const bundleIdentifier = String(branding.bundleIdentifier ?? "").trim();
  const appleTeamId = String(branding.appleTeamId ?? "").trim();
  const appleTeamType = String(branding.appleTeamType ?? "INDIVIDUAL").trim();
  const apiBase = String(branding.apiBase ?? "").trim().replace(/\/$/, "");

  if (!name) throw new Error("mobile/branding.json is missing a name.");
  if (!/^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/.test(bundleIdentifier)) {
    throw new Error(
      `bundleIdentifier "${bundleIdentifier}" should look like app.sharebetter.ios`,
    );
  }
  if (!/^https:\/\/[^/\s]+/i.test(apiBase)) {
    throw new Error("apiBase in mobile/branding.json must start with https://");
  }
  if (!["INDIVIDUAL", "COMPANY_OR_ORGANIZATION", "IN_HOUSE"].includes(appleTeamType)) {
    throw new Error(
      "appleTeamType must be INDIVIDUAL, COMPANY_OR_ORGANIZATION, or IN_HOUSE.",
    );
  }
  if (appleTeamId && !/^[A-Z0-9]{10}$/.test(appleTeamId)) {
    throw new Error(
      "appleTeamId must be the 10-character Team ID from developer.apple.com, with no spaces.",
    );
  }
  if (options.requireTeam && !appleTeamId) {
    throw new Error(
      "appleTeamId in mobile/branding.json is empty. Put the Apple Team ID there, commit it, and run this again.",
    );
  }

  return {
    name,
    bundleIdentifier,
    appleTeamId,
    appleTeamType,
    apiBase,
    appGroup: `group.${bundleIdentifier}`,
    extensionBundleIdentifier: `${bundleIdentifier}.share`,
    sku: "sharebetter-ios",
  };
}

function xml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function writeAppConfig(brand) {
  const expo = {
    name: brand.name,
    slug: "sharebetter",
    scheme: "sharebetter",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    ios: {
      bundleIdentifier: brand.bundleIdentifier,
      supportsTablet: false,
      entitlements: {
        "com.apple.security.application-groups": [brand.appGroup],
      },
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        CFBundleDisplayName: brand.name,
      },
    },
    plugins: [
      "expo-router",
      "expo-status-bar",
      [
        "expo-splash-screen",
        {
          backgroundColor: "#ffffff",
          image: "./assets/splash-icon.png",
          imageWidth: 180,
        },
      ],
      [
        "expo-build-properties",
        { ios: { deploymentTarget: "16.4" } },
      ],
      "@bacons/apple-targets",
    ],
    extra: {
      apiBase: brand.apiBase,
      appGroup: brand.appGroup,
      eas: {
        build: {
          experimental: {
            ios: {
              appExtensions: [
                {
                  targetName: "ShareExtension",
                  bundleIdentifier: brand.extensionBundleIdentifier,
                  entitlements: {
                    "com.apple.security.application-groups": [brand.appGroup],
                  },
                },
              ],
            },
          },
        },
      },
    },
  };
  if (brand.appleTeamId) expo.ios.appleTeamId = brand.appleTeamId;

  writeFileSync(join(root, "app.json"), `${JSON.stringify({ expo }, null, 2)}\n`);
  writeFileSync(join(root, "targets/share/Info.plist"), infoPlist(brand));
}

function infoPlist(brand) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>${xml(brand.name)}</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleName</key>
  <string>$(PRODUCT_NAME)</string>
  <key>CFBundlePackageType</key>
  <string>XPC!</string>
  <key>CFBundleShortVersionString</key>
  <string>$(MARKETING_VERSION)</string>
  <key>CFBundleVersion</key>
  <string>$(CURRENT_PROJECT_VERSION)</string>
  <key>NSExtension</key>
  <dict>
    <key>NSExtensionAttributes</key>
    <dict>
      <key>NSExtensionActivationRule</key>
      <dict>
        <key>NSExtensionActivationSupportsText</key>
        <true/>
        <key>NSExtensionActivationSupportsWebPageWithMaxCount</key>
        <integer>1</integer>
        <key>NSExtensionActivationSupportsWebURLWithMaxCount</key>
        <integer>1</integer>
      </dict>
    </dict>
    <key>NSExtensionPointIdentifier</key>
    <string>com.apple.share-services</string>
    <key>NSExtensionPrincipalClass</key>
    <string>$(PRODUCT_MODULE_NAME).ShareViewController</string>
  </dict>
</dict>
</plist>
`;
}

const isMain =
  process.argv[1] &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  const command = process.argv[2];
  if (command === "check") {
    console.log(JSON.stringify(loadBranding({ requireTeam: true })));
  } else if (command === "write-app-json") {
    writeAppConfig(loadBranding());
    console.log("Wrote mobile/app.json and the share extension Info.plist from branding.json.");
  } else {
    console.error("Usage: node scripts/branding.mjs check|write-app-json");
    process.exit(1);
  }
}
