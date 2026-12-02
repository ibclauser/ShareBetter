// JS twin of identity.dev.ts so Turbopack can resolve the .js import from identity.ts.
// Keep in sync with identity.dev.ts when changing the simulated viewer.

export const DEV_VIEWER = {
  sub: "user:dev",
  email: "dev@example.com",
  name: "Dev Viewer",
  teamId: 1,
  teamRole: "admin",
};
