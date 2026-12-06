import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import {
  isAuthConfigured,
  setAdminSessionCookie,
  signAdminToken,
} from "@/lib/auth";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ensureInitialData } from "@/lib/seed";
import { loginSchema } from "@/lib/validation";
import { Admin } from "@/models/Admin";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`admin-login:${ip}`, 8, 15 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many login attempts. Try again in ${rate.retryAfterSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  if (!isMongoConfigured() || !isAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server environment is not configured. Ensure MONGODB_URI and ADMIN_JWT_SECRET are set.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    await connectDB();
    await ensureInitialData();

    const email = parsed.data.email.toLowerCase();
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(
      parsed.data.password,
      admin.passwordHash
    );
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signAdminToken({
      adminId: admin._id.toString(),
      email: admin.email,
      name: admin.name,
      role: "admin",
    });

    await setAdminSessionCookie(token);

    return NextResponse.json({
      success: true,
      admin: {
        email: admin.email,
        name: admin.name,
      },
    });
  } catch (error) {
    console.error("POST /api/admin/login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
