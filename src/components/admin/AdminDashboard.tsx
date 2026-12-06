"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Flame,
  FolderCog,
  LayoutDashboard,
  LogOut,
  Settings,
  UploadCloud,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  PdfViewerModal,
  type PdfViewerState,
} from "@/components/PdfViewerModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AcademicSettingsTab } from "@/components/admin/AcademicSettingsTab";
import { ImportantQuestionsTab } from "@/components/admin/ImportantQuestionsTab";
import { ManageResourcesTab } from "@/components/admin/ManageResourcesTab";
import { UploadResourceForm } from "@/components/admin/UploadResourceForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CREATOR_NAME, DEFAULT_EXAM_YEARS, SITE_NAME } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/utils";
import type { CourseItem, ResourceItem, SubjectItem } from "@/types/noteved";

interface AdminDashboardProps {
  adminEmail: string;
  adminName: string;
}

type AdminTab =
  | "overview"
  | "upload"
  | "manage"
  | "questions"
  | "settings";

export function AdminDashboard({ adminEmail, adminName }: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<AdminTab>("overview");
  const [stats, setStats] = React.useState({
    totalResources: 0,
    publishedResources: 0,
    totalSubjects: 0,
    totalDownloads: 0,
    totalQuestions: 0,
  });
  const [systemStatus, setSystemStatus] = React.useState({
    mongoConfigured: true,
    cloudinaryConfigured: true,
    authConfigured: true,
  });
  const [recentResources, setRecentResources] = React.useState<ResourceItem[]>([]);
  const [reports, setReports] = React.useState([]);
  const [courses, setCourses] = React.useState<CourseItem[]>([]);
  const [subjects, setSubjects] = React.useState<SubjectItem[]>([]);
  const [teacherNames, setTeacherNames] = React.useState<string[]>([]);
  const [examYears, setExamYears] = React.useState<string[]>(DEFAULT_EXAM_YEARS);
  const [contactEmail, setContactEmail] = React.useState("contact@noteved.in");
  const [disclaimerText, setDisclaimerText] = React.useState("");
  const [viewer, setViewer] = React.useState<PdfViewerState | null>(null);

  const loadAll = React.useCallback(async () => {
    const [ovRes, acRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch("/api/admin/academic"),
    ]);

    if (ovRes.status === 401 || acRes.status === 401) {
      router.push("/admin/login");
      return;
    }

    if (ovRes.ok) {
      const ov = await ovRes.json();
      setStats(ov.stats);
      setSystemStatus(ov.systemStatus);
      setRecentResources(ov.recentResources || []);
      setReports(ov.reports || []);
    }

    if (acRes.ok) {
      const ac = await acRes.json();
      setCourses(ac.courses || []);
      setSubjects(ac.subjects || []);
      setTeacherNames(ac.settings?.teacherNames || []);
      setExamYears(ac.settings?.examYears || DEFAULT_EXAM_YEARS);
      setContactEmail(ac.settings?.contactEmail || "contact@noteved.in");
      setDisclaimerText(ac.settings?.disclaimerText || "");
    }
  }, [router]);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: "upload",
      label: "Upload Resource",
      icon: <UploadCloud className="h-4 w-4" />,
    },
    {
      id: "manage",
      label: "Manage Resources",
      icon: <FolderCog className="h-4 w-4" />,
    },
    {
      id: "questions",
      label: "Important Questions",
      icon: <Flame className="h-4 w-4" />,
    },
    {
      id: "settings",
      label: "Academic & Settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#06101e]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#06101e]/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo href="/admin" />
            <Badge variant="navy">Admin Panel</Badge>
            <span className="hidden text-xs text-slate-500 dark:text-slate-400 md:inline">
              Created by {CREATOR_NAME}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:inline">
              {adminName} ({adminEmail})
            </span>
            <Button variant="outline" size="sm" asChild>
              <Link href="/" target="_blank">
                <ExternalLink className="h-3.5 w-3.5" />
                Student Site
              </Link>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Missing Env Notice if applicable */}
        {(!systemStatus.mongoConfigured || !systemStatus.cloudinaryConfigured) && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Environment Setup Required</p>
              <p className="mt-0.5">
                {!systemStatus.mongoConfigured &&
                  "MONGODB_URI is missing. "}
                {!systemStatus.cloudinaryConfigured &&
                  "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are missing for persistent PDF storage."}
              </p>
            </div>
          </div>
        )}

        {/* Minimal Section Switcher */}
        <div className="mb-6 flex flex-wrap gap-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-[#0B192C] text-white shadow-sm dark:bg-blue-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0c1b30] dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Simple Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Uploaded Resources
                  </span>
                  <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalResources}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.publishedResources} published publicly
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Subjects
                  </span>
                  <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalSubjects}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Across {courses.length} active course(s)
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Downloads
                  </span>
                  <Download className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalDownloads}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.totalQuestions} verified important questions
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setTab("upload")}>
                <UploadCloud className="h-4 w-4" />
                Upload Resource
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setTab("manage")}
              >
                <FolderCog className="h-4 w-4" />
                Manage Resources
              </Button>
            </div>

            {/* Recently Uploaded Resources */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recently Uploaded Resources
              </h2>
              {recentResources.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  No resources uploaded yet. Click &ldquo;Upload Resource&rdquo; to publish your first PDF.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {recentResources.map((res) => (
                    <div
                      key={res._id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="navy">{res.subjectCode}</Badge>
                          <Badge variant="default">{res.category}</Badge>
                          <Badge variant={res.published ? "success" : "warning"}>
                            {res.published ? "Published" : "Draft"}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {res.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatBytes(res.fileSize)} • {res.downloadCount} downloads •{" "}
                          {formatDate(res.createdAt)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setViewer({
                            open: true,
                            title: res.title,
                            subtitle: `${res.subjectCode} • ${res.category}`,
                            previewUrl: `/api/resources/${res._id}/file?kind=paper`,
                            downloadUrl: `/api/resources/${res._id}/file?kind=paper&download=1`,
                          })
                        }
                      >
                        Preview
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "upload" && (
          <UploadResourceForm
            courses={courses}
            subjects={subjects}
            teacherNames={teacherNames}
            examYears={examYears}
            onUploaded={loadAll}
          />
        )}

        {tab === "manage" && (
          <ManageResourcesTab
            subjects={subjects}
            onChanged={loadAll}
            onPreview={(opts) => setViewer({ open: true, ...opts })}
          />
        )}

        {tab === "questions" && (
          <ImportantQuestionsTab subjects={subjects} onChanged={loadAll} />
        )}

        {tab === "settings" && (
          <AcademicSettingsTab
            courses={courses}
            subjects={subjects}
            teacherNames={teacherNames}
            examYears={examYears}
            contactEmail={contactEmail}
            disclaimerText={disclaimerText}
            reports={reports}
            onRefresh={loadAll}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0c1b30] dark:text-slate-400">
        {SITE_NAME} Admin Panel • Created by {CREATOR_NAME}
      </footer>

      <PdfViewerModal viewer={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}
