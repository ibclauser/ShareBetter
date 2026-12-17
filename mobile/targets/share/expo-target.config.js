const branding = require("../../branding.json");

/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => {
  const groups = config.ios?.entitlements?.["com.apple.security.application-groups"];
  return {
    type: "share",
    name: "ShareExtension",
    displayName: branding.name,
    bundleIdentifier: ".share",
    frameworks: ["SwiftUI"],
    deploymentTarget: "16.4",
    exportJs: false,
    entitlements: groups
      ? { "com.apple.security.application-groups": groups }
      : undefined,
  };
};
