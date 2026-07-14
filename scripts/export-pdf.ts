#!/usr/bin/env bun
/**
 * Exports the resume to PDF using a headless browser.
 *
 * Usage:
 *   bun run scripts/export-pdf.ts
 *
 * Builds the site, serves it locally, prints to PDF, then exits.
 * Output: <Name>-Resume.pdf in the project root.
 */

import puppeteer from "puppeteer";
import { $ } from "bun";
import { load } from "js-yaml";
import type { ResumeData } from "../src/data/resume.ts";

const resume = load(await Bun.file("resume.yaml").text()) as ResumeData;

const PORT = 4173;
const SERVER_TIMEOUT_MS = 30_000;
const ORIGIN = `http://localhost:${PORT}`;
const FILENAME = `${resume.name.replace(/\s+/g, "-")}-Resume.pdf`;

/** Polls the preview server until it serves a response, rather than guessing at a sleep. */
async function waitForServer(deadlineMs: number): Promise<void> {
  const deadline = Date.now() + deadlineMs;
  while (Date.now() < deadline) {
    try {
      await fetch(ORIGIN);
      return;
    } catch {
      await Bun.sleep(100); // not listening yet
    }
  }
  throw new Error(`Preview server did not start within ${deadlineMs} ms`);
}

// ── 1. Build the site ──────────────────────────────────────────────────────
console.log("Building site...");
await $`bun run build`.quiet();

// ── 2. Start vite preview ──────────────────────────────────────────────────
console.log(`Starting preview server on port ${PORT}...`);
const server = Bun.spawn(
  ["bun", "x", "vite", "preview", "--port", String(PORT), "--strictPort"],
  { stdout: "ignore", stderr: "ignore" },
);

// The browser and the server are both cleaned up here, so a failure anywhere
// below (including puppeteer.launch) can't leave either process orphaned in CI.
try {
  await waitForServer(SERVER_TIMEOUT_MS);

  // ── 3. Launch browser and print ──────────────────────────────────────────
  console.log("Launching headless browser...");
  const browser = await puppeteer.launch({
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();

    // Match A4 viewport so layout is stable before printing
    await page.setViewport({ width: 794, height: 1123 });
    await page.goto(`${ORIGIN}/#resume`, { waitUntil: "networkidle0" });
    await page.waitForSelector(".resume", { visible: true });

    // font-display: swap will happily print the fallback face if we don't wait —
    // networkidle0 alone doesn't guarantee the webfonts have been applied.
    await page.evaluate(() => document.fonts.ready);

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "1.2cm", right: "1.5cm", bottom: "1.2cm", left: "1.5cm" },
    });

    await Bun.write(FILENAME, pdfBuffer);
    console.log(`✓ PDF saved: ${FILENAME}`);
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
