import branding from "../branding.json";

export const appName = branding.name;
export const apiBase = branding.apiBase.replace(/\/$/, "");
export const appGroup = `group.${branding.bundleIdentifier}`;

export const sessionKeys = {
  token: "sb_token",
  apiBase: "sb_api_base",
} as const;
