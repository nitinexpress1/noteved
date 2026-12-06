import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();

  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : "";
  };

  const rl = readline.createInterface({ input, output });

  try {
    const emailArg = getArg("--email") || process.env.ADMIN_EMAIL || "";
    const nameArg = getArg("--name") || "Nitin Pal";
    const passArg = getArg("--password");

    const email = (
      emailArg || (await rl.question("Admin email (e.g. nitin@noteved.in): "))
    )
      .trim()
      .toLowerCase();

    if (!email || !email.includes("@")) {
      console.error("Error: A valid email address is required.");
      process.exit(1);
    }

    const password =
      passArg ||
      (await rl.question("Admin password (min 8 characters): ")).trim();

    if (!password || password.length < 8) {
      console.error("Error: Password must be at least 8 characters long.");
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const jwtSecret =
      process.env.ADMIN_JWT_SECRET?.trim() ||
      crypto.randomBytes(32).toString("hex");

    const mongoUri = process.env.MONGODB_URI?.trim();
    if (mongoUri) {
      await mongoose.connect(mongoUri, { bufferCommands: false });
      const AdminSchema = new mongoose.Schema(
        {
          email: { type: String, required: true, unique: true, lowercase: true },
          passwordHash: { type: String, required: true },
          name: { type: String, default: "Nitin Pal" },
          role: { type: String, default: "admin" },
        },
        { timestamps: true }
      );
      const Admin =
        mongoose.models.Admin || mongoose.model("Admin", AdminSchema);

      await Admin.findOneAndUpdate(
        { email },
        {
          $set: {
            email,
            passwordHash,
            name: nameArg,
            role: "admin",
          },
        },
        { upsert: true, new: true }
      );

      await mongoose.disconnect();
      console.log(`\nAdmin account saved to MongoDB Atlas for: ${email}`);
    } else {
      console.log(
        "\nMONGODB_URI not found in .env.local — skipping database insert."
      );
    }

    console.log("\nAdd these values to your .env.local and Vercel Environment Variables:");
    console.log(`ADMIN_EMAIL=${email}`);
    console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
    console.log(`ADMIN_JWT_SECRET=${jwtSecret}`);
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error("Failed to add admin:", err);
  process.exit(1);
});
