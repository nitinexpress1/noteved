import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/api-helpers";
import { setAdminSessionCookie, signAdminToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Admin } from "@/models/Admin";

const updateAccountSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newEmail: z.string().trim().email("Enter a valid email address").optional(),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .optional()
    .or(z.literal("")),
});

export async function POST(request: NextRequest) {
  const { admin, error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = updateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { currentPassword, newEmail, newPassword } = parsed.data;
    if (!newEmail && !newPassword) {
      return NextResponse.json(
        { error: "Enter a new email or new password to update." },
        { status: 400 }
      );
    }

    await connectDB();
    const adminDoc = await Admin.findById(admin.adminId);
    if (!adminDoc) {
      return NextResponse.json(
        { error: "Admin account not found." },
        { status: 404 }
      );
    }

    const valid = await bcrypt.compare(currentPassword, adminDoc.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    if (newEmail) {
      adminDoc.email = newEmail.toLowerCase();
    }
    if (newPassword) {
      adminDoc.passwordHash = await bcrypt.hash(newPassword, 12);
    }
    await adminDoc.save();

    const token = await signAdminToken({
      adminId: adminDoc._id.toString(),
      email: adminDoc.email,
      name: adminDoc.name,
      role: "admin",
    });
    await setAdminSessionCookie(token);

    return NextResponse.json({
      success: true,
      email: adminDoc.email,
      message: "Admin login credentials updated successfully.",
    });
  } catch (err) {
    console.error("POST /api/admin/account error:", err);
    return NextResponse.json(
      { error: "Failed to update admin account." },
      { status: 500 }
    );
  }
}
