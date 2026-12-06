import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pdfjsBuild = path.join(root, "node_modules", "pdfjs-dist");
const publicDir = path.join(root, "public");

const workerSrc = path.join(pdfjsBuild, "build", "pdf.worker.min.mjs");
const workerDest = path.join(publicDir, "pdf.worker.min.mjs");

if (fs.existsSync(workerSrc)) {
  fs.mkdirSync(publicDir, { recursive: true });
  fs.copyFileSync(workerSrc, workerDest);
  console.log("Copied pdf.worker.min.mjs to public/");
} else {
  console.warn("pdf.worker.min.mjs not found yet; skipping copy.");
}

for (const folder of ["standard_fonts", "cmaps"]) {
  const srcDir = path.join(pdfjsBuild, folder);
  const destDir = path.join(publicDir, "pdfjs", folder);
  if (fs.existsSync(srcDir)) {
    fs.mkdirSync(destDir, { recursive: true });
    fs.cpSync(srcDir, destDir, { recursive: true });
    console.log(`Copied ${folder} to public/pdfjs/${folder}`);
  }
}
