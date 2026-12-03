// Writes public/runtime/motion-frame.js. Run after changing anything frame/host.tsx imports.
// Usage: npx tsx scripts/build-animation-frame.ts

import fs from "node:fs";
import path from "node:path";
import { bundleFrameRuntime, FRAME_OUTPUT } from "./animation-frame-bundle";

async function main() {
  const code = await bundleFrameRuntime();
  fs.mkdirSync(path.dirname(FRAME_OUTPUT), { recursive: true });
  fs.writeFileSync(FRAME_OUTPUT, code);
  console.log(`wrote ${path.relative(process.cwd(), FRAME_OUTPUT)} (${(code.length / 1024).toFixed(0)} KB)`);
}

main().catch((error) => { console.error(error); process.exit(1); });
