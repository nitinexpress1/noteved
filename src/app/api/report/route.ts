import { NextRequest, NextResponse } from "next/server";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validation";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`report:${ip}`, 10, 15 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details." },
        { status: 400 }
      );
    }

    if (!isMongoConfigured()) {
      return NextResponse.json(
        { error: "Database is not connected yet." },
        { status: 503 }
      );
    }

    await connectDB();
    await WebsiteSetting.updateOne(
      { key: "primary" },
      {
        $push: {
          reports: {
            $each: [{ ...parsed.data, reportedAt: new Date() }],
            $slice: -100,
          },
        },
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      message: "Thank you. Your feedback/report has been submitted to Nitin Pal.",
    });
  } catch (error) {
    console.error("POST /api/report error:", error);
    return NextResponse.json(
      { error: "Unable to submit report right now." },
      { status: 500 }
    );
  }
}
