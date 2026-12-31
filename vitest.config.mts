import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: {
      OIDC_ISSUER: "https://api.example",
      NOTES_CLIENT_ID: "notes",
      NOTES_CLIENT_SECRET: "test-secret",
      SESSION_SECRET: "ab".repeat(32),
      ACCOUNTS_URL: "https://accounts.example",
      NEXT_PUBLIC_APP_URL: "https://notes.example",
    },
  },
});
