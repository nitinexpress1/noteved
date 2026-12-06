import fs from "node:fs";
import path from "node:path";

const source = path.join(
  process.cwd(),
  "node_modules",
  "pdfjs-dist",
  "build",
  "pdf.worker.min.mjs"
);
const targetDir = path.join(process.cwd(), "public");
const target = path.join(targetDir, "pdf.worker.min.mjs");

if (fs.existsSync(source)) {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(source, target);
  console.log("Copied pdf.worker.min.mjs to public/");
} else {
  console.warn("pdf.worker.min.mjs not found yet; skipping copy.");
}
