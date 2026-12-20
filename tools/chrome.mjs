// Use a fresh browser profile, independent of the user's browsing session.
import { chromium } from 'playwright-core';

export function launchChrome() {
  return chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
}
