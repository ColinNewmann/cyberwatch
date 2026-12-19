import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:5197/cyberwatch/",
    viewport: { width: 1440, height: 900 },
    launchOptions: { channel: process.env.BROWSER_CHANNEL || undefined },
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command:
          "node node_modules/vite/bin/vite.js preview --base=/cyberwatch/ --host 127.0.0.1 --port 5197 --strictPort",
        url: "http://127.0.0.1:5197/cyberwatch/",
        reuseExistingServer: true,
      },
});
