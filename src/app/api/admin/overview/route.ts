import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-helpers";
import { isAuthConfigured } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { ImportantQuestion } from "@/models/ImportantQuestion";
import { Resource } from "@/models/Resource";
import { Subject } from "@/models/Subject";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export const dynamic = "force-dynamic";

export async function GET() {
  const { admin, error } = await requireAdminApi();
  if (error) return error;

  if (!isMongoConfigured()) {
    return NextResponse.json({
      admin,
      systemStatus: {
        mongoConfigured: false,
        cloudinaryConfigured: isCloudinaryConfigured(),
        authConfigured: isAuthConfigured(),
      },
      stats: {
        totalResources: 0,
        publishedResources: 0,
        totalSubjects: 0,
        totalDownloads: 0,
        totalQuestions: 0,
      },
      recentResources: [],
      reports: [],
    });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const [
      totalResources,
      publishedResources,
      totalSubjects,
      totalQuestions,
      downloadAgg,
      recentResources,
      settings,
    ] = await Promise.all([
      Resource.countDocuments(),
      Resource.countDocuments({ published: true }),
      Subject.countDocuments({ isActive: true }),
      ImportantQuestion.countDocuments(),
      Resource.aggregate([
        { $group: { _id: null, total: { $sum: "$downloadCount" } } },
      ]),
      Resource.find().sort({ createdAt: -1 }).limit(8).lean(),
      WebsiteSetting.findOne({ key: "primary" }).lean(),
    ]);

    return NextResponse.json({
      admin,
      systemStatus: {
        mongoConfigured: true,
        cloudinaryConfigured: isCloudinaryConfigured(),
        authConfigured: isAuthConfigured(),
      },
      stats: {
        totalResources,
        publishedResources,
        totalSubjects,
        totalDownloads: downloadAgg[0]?.total || 0,
        totalQuestions,
      },
      recentResources,
      reports: (settings?.reports || []).slice().reverse().slice(0, 20),
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }
}
