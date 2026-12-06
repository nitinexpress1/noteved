import { NextResponse } from "next/server";
import { getAdminSession, type AdminSessionPayload } from "@/lib/auth";

export async function requireAdminApi(): Promise<
  { admin: AdminSessionPayload; error: null } | { admin: null; error: NextResponse }
> {
  const admin = await getAdminSession();
  if (!admin) {
    return {
      admin: null,
      error: NextResponse.json(
        { error: "Unauthorized. Admin sign-in required." },
        { status: 401 }
      ),
    };
  }
  return { admin, error: null };
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
