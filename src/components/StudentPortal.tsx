"use client";

import * as React from "react";
import {
  ArrowDown,
  BookOpen,
  Calendar,
  Clock,
  FileSearch,
  Filter,
  Flame,
  GraduationCap,
  Layers,
  Search,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { FooterSection } from "@/components/FooterSection";
import { ImportantQuestionCard } from "@/components/ImportantQuestionCard";
import {
  PdfViewerModal,
  type PdfViewerState,
} from "@/components/PdfViewerModal";
import { ResourceCard } from "@/components/ResourceCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CREATOR_NAME,
  DEFAULT_EXAM_YEARS,
  DISCLAIMER_TEXT,
  INITIAL_COURSE,
  INITIAL_SUBJECTS,
  RESOURCE_CATEGORIES,
} from "@/lib/constants";
import type {
  CourseItem,
  ImportantQuestionItem,
  PublicSettings,
  ResourceItem,
  SubjectItem,
} from "@/types/noteved";

interface StudentPortalProps {
  initialCourses: CourseItem[];
  initialSubjects: SubjectItem[];
  initialResources: ResourceItem[];
  initialRecent: ResourceItem[];
  initialQuestions: ImportantQuestionItem[];
  initialTeachers: string[];
  initialYears: string[];
  initialSettings: PublicSettings;
  sharedResourceId?: string;
}

export function StudentPortal({
  initialCourses,
  initialSubjects,
  initialResources,
  initialRecent,
  initialQuestions,
  initialTeachers,
  initialYears,
  initialSettings,
  sharedResourceId,
}: StudentPortalProps) {
  const courses = React.useMemo(
    () => (initialCourses.length ? initialCourses : [INITIAL_COURSE]),
    [initialCourses]
  );
  const allSubjects = React.useMemo(
    () => (initialSubjects.length ? initialSubjects : [...INITIAL_SUBJECTS]),
    [initialSubjects]
  );

  const universities = React.useMemo(
    () => Array.from(new Set(courses.map((c) => c.university))),
    [courses]
  );

  const [university, setUniversity] = React.useState(
    universities[0] || "AKTU"
  );
  const availableCourses = React.useMemo(
    () => courses.filter((c) => c.university === university),
    [courses, university]
  );
  const [course, setCourse] = React.useState(
    availableCourses[0]?.course || "MCA"
  );
  const availableSemesters = React.useMemo(() => {
    const found = availableCourses.find((c) => c.course === course);
    return found?.semesters?.length ? found.semesters : [1];
  }, [availableCourses, course]);

  const [semester, setSemester] = React.useState<number>(
    availableSemesters[0] || 1
  );
  const [selectedSubjectCode, setSelectedSubjectCode] =
    React.useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] =
    React.useState<string>("ALL");
  const [selectedTeacher, setSelectedTeacher] = React.useState<string>("ALL");
  const [selectedYear, setSelectedYear] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const [resources, setResources] =
    React.useState<ResourceItem[]>(initialResources);
  const [recentResources, setRecentResources] =
    React.useState<ResourceItem[]>(initialRecent);
  const [questions, setQuestions] =
    React.useState<ImportantQuestionItem[]>(initialQuestions);
  const [loading, setLoading] = React.useState(false);
  const [viewer, setViewer] = React.useState<PdfViewerState | null>(null);
  const materialsSectionRef = React.useRef<HTMLElement | null>(null);

  const subjectCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of resources) {
      map[r.subjectCode] = (map[r.subjectCode] || 0) + 1;
    }
    return map;
  }, [resources]);

  const filteredSubjects = React.useMemo(
    () =>
      allSubjects.filter(
        (s) =>
          s.university === university &&
          s.course === course &&
          Number(s.semester) === Number(semester)
      ),
    [allSubjects, university, course, semester]
  );

  // Sync dependent dropdowns when university or course changes
  React.useEffect(() => {
    if (!availableCourses.some((c) => c.course === course)) {
      setCourse(availableCourses[0]?.course || "");
    }
  }, [availableCourses, course]);

  React.useEffect(() => {
    if (!availableSemesters.includes(semester)) {
      setSemester(availableSemesters[0] || 1);
    }
  }, [availableSemesters, semester]);

  // Open shared resource automatically when ?resource=<id> is present
  React.useEffect(() => {
    if (!sharedResourceId) return;
    const match =
      initialResources.find((r) => r._id === sharedResourceId) ||
      initialRecent.find((r) => r._id === sharedResourceId);
    if (match) {
      setViewer({
        open: true,
        title: match.title,
        subtitle: `${match.subjectCode} • ${match.category}`,
        previewUrl: `/api/resources/${match._id}/file?kind=paper`,
        downloadUrl: `/api/resources/${match._id}/file?kind=paper&download=1`,
      });
    }
  }, [sharedResourceId, initialResources, initialRecent]);

  const fetchFiltered = React.useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (university) params.set("university", university);
        if (course) params.set("course", course);
        if (semester) params.set("semester", String(semester));
        if (selectedSubjectCode !== "ALL")
          params.set("subjectCode", selectedSubjectCode);
        if (selectedCategory !== "ALL")
          params.set("category", selectedCategory);
        if (selectedTeacher !== "ALL")
          params.set("teacherName", selectedTeacher);
        if (selectedYear !== "ALL") params.set("examYear", selectedYear);
        if (searchQuery.trim()) params.set("q", searchQuery.trim());

        const qParams = new URLSearchParams();
        if (university) qParams.set("university", university);
        if (course) qParams.set("course", course);
        if (semester) qParams.set("semester", String(semester));
        if (selectedSubjectCode !== "ALL")
          qParams.set("subjectCode", selectedSubjectCode);
        if (searchQuery.trim()) qParams.set("q", searchQuery.trim());

        const [resResp, qResp, recentResp] = await Promise.all([
          fetch(`/api/resources?${params.toString()}`, {
            signal,
            cache: "no-store",
          }),
          fetch(`/api/important-questions?${qParams.toString()}`, {
            signal,
            cache: "no-store",
          }),
          fetch(`/api/resources?recent=true&limit=6`, {
            signal,
            cache: "no-store",
          }),
        ]);

        if (resResp.ok) {
          const data = await resResp.json();
          setResources(data.resources || []);
        }
        if (qResp.ok) {
          const qData = await qResp.json();
          setQuestions(qData.questions || []);
        }
        if (recentResp.ok) {
          const rData = await recentResp.json();
          setRecentResources(rData.resources || []);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Filter fetch error:", err);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      university,
      course,
      semester,
      selectedSubjectCode,
      selectedCategory,
      selectedTeacher,
      selectedYear,
      searchQuery,
    ]
  );

  // Debounced fetch whenever filters or search query change
  const isFirstRender = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchFiltered(controller.signal);
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchFiltered]);

  // Auto-refresh when returning to this browser tab (e.g. after uploading in /admin)
  React.useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        fetchFiltered();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [fetchFiltered]);

  const hasActiveFilters =
    selectedSubjectCode !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedTeacher !== "ALL" ||
    selectedYear !== "ALL" ||
    searchQuery.trim().length > 0;

  const clearAllFilters = () => {
    setSelectedSubjectCode("ALL");
    setSelectedCategory("ALL");
    setSelectedTeacher("ALL");
    setSelectedYear("ALL");
    setSearchQuery("");
  };

  const activeSubjectObj = filteredSubjects.find(
    (s) => s.code === selectedSubjectCode
  );

  const teacherOptions = initialTeachers;
  const yearOptions = initialYears.length ? initialYears : DEFAULT_EXAM_YEARS;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#06101e]">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#06101e]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo showTagline />

          {/* Global Search Bar */}
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject, code (BMC101), teacher, exam year, topic..."
              aria-label="Global search study materials"
              className="pl-10 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-br from-[#0B192C] via-[#112645] to-[#1a3a6c] text-white dark:border-slate-800">
          <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
            <div className="max-w-3xl animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-medium text-blue-100">
                <Sparkles className="h-3.5 w-3.5 text-blue-300" />
                <span>Created by {CREATOR_NAME}</span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                Your Complete Exam Preparation Companion
              </h1>

              <p className="mt-4 text-base leading-relaxed text-blue-100/90 sm:text-lg">
                Access teacher notes, complete study materials, solved previous
                year papers, important questions and revision notes — all in one
                place.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  className="bg-white text-[#0B192C] hover:bg-blue-50 dark:bg-white dark:text-[#0B192C] dark:hover:bg-blue-50"
                  asChild
                >
                  <a href="#academic-explorer">
                    Explore Study Materials
                    <ArrowDown className="h-4 w-4" />
                  </a>
                </Button>
                <span className="text-xs text-blue-200/80">
                  No registration or login required • Instant PDF preview &
                  download
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Academic Selection & Subject Explorer */}
        <section
          id="academic-explorer"
          className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8"
        >
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                  Select Academic Program & Subject
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                  Choose your university, course, semester, and subject to view
                  notes and papers immediately.
                </p>
              </div>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearAllFilters}>
                  <X className="h-3.5 w-3.5" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* 4 Dropdown Filters */}
            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  University
                </label>
                <select
                  value={university}
                  onChange={(e) => {
                    setUniversity(e.target.value);
                    setSelectedSubjectCode("ALL");
                  }}
                  aria-label="Select University"
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-[#081322] dark:text-white"
                >
                  {universities.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Course
                </label>
                <select
                  value={course}
                  onChange={(e) => {
                    setCourse(e.target.value);
                    setSelectedSubjectCode("ALL");
                  }}
                  aria-label="Select Course"
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-[#081322] dark:text-white"
                >
                  {availableCourses.map((c) => (
                    <option key={c.course} value={c.course}>
                      {c.course}
                      {c.courseFullName ? ` — ${c.courseFullName}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => {
                    setSemester(Number(e.target.value));
                    setSelectedSubjectCode("ALL");
                  }}
                  aria-label="Select Semester"
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-[#081322] dark:text-white"
                >
                  {availableSemesters.map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Subject
                </label>
                <select
                  value={selectedSubjectCode}
                  onChange={(e) => setSelectedSubjectCode(e.target.value)}
                  aria-label="Select Subject"
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-[#081322] dark:text-white"
                >
                  <option value="ALL">All Subjects (Semester {semester})</option>
                  {filteredSubjects.map((sub) => (
                    <option key={sub.code} value={sub.code}>
                      {sub.code} — {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Rounded Subject Cards */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {university} • {course} • Semester {semester} Subjects
                </span>
                {selectedSubjectCode !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectCode("ALL")}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                  >
                    Show all subjects
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSubjects.map((sub) => {
                  const isActive = selectedSubjectCode === sub.code;
                  const count = subjectCounts[sub.code] || 0;
                  return (
                    <button
                      key={sub.code}
                      type="button"
                      onClick={() => {
                        const next = isActive ? "ALL" : sub.code;
                        setSelectedSubjectCode(next);
                        if (next !== "ALL") {
                          setTimeout(() => {
                            materialsSectionRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }, 80);
                        }
                      }}
                      className={`group flex items-start gap-3 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                        isActive
                          ? "border-blue-600 bg-[#0B192C] text-white shadow-md dark:border-blue-500 dark:bg-blue-600"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-[#081322] dark:text-slate-100 dark:hover:border-blue-700"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                        }`}
                      >
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-block text-xs font-bold tracking-wide ${
                              isActive
                                ? "text-blue-200"
                                : "text-blue-700 dark:text-blue-400"
                            }`}
                          >
                            {sub.code}
                          </span>
                          {count > 0 && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                              }`}
                            >
                              {count} {count === 1 ? "PDF" : "PDFs"}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">
                          {sub.name}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Category Filter Chips + Secondary Filters */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Filter by Category, Teacher & Exam Year
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Teacher Filter */}
                <div className="flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    aria-label="Filter by teacher name"
                    className="h-8.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#081322] dark:text-slate-100"
                  >
                    <option value="ALL">All Teachers</option>
                    {teacherOptions.map((teacher) => (
                      <option key={teacher} value={teacher}>
                        {teacher}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Exam Year Filter */}
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    aria-label="Filter by examination year"
                    className="h-8.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#081322] dark:text-slate-100"
                  >
                    <option value="ALL">All Exam Years</option>
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Category Chips */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === "ALL"
                    ? "bg-[#0B192C] text-white dark:bg-blue-600"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#081322] dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                All Categories
              </button>
              {RESOURCE_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(active ? "ALL" : category)
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0B192C] text-white dark:bg-blue-600"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#081322] dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filtered Study Materials Grid */}
        <section
          id="available-materials"
          ref={materialsSectionRef}
          className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-8 sm:px-6 lg:px-8"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {activeSubjectObj
                  ? `${activeSubjectObj.code} — ${activeSubjectObj.name}`
                  : "Available Study Materials"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {loading
                  ? "Searching resources..."
                  : `${resources.length} resource${resources.length === 1 ? "" : "s"} found`}
              </p>
            </div>
            {selectedCategory !== "ALL" && (
              <Badge variant="default">
                <Layers className="h-3 w-3" />
                {selectedCategory}
              </Badge>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0c1b30]"
                >
                  <Skeleton className="h-11 w-28" />
                  <Skeleton className="mt-4 h-5 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-1/2" />
                  <Skeleton className="mt-6 h-9 w-full" />
                </div>
              ))}
            </div>
          ) : resources.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {resources.map((res) => (
                <ResourceCard
                  key={res._id}
                  resource={res}
                  onPreview={(opts) => setViewer({ open: true, ...opts })}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0c1b30]">
              <FileSearch className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                No study materials match these filters yet
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                {hasActiveFilters
                  ? "Try clearing one or more filters or searching with another subject code or keyword."
                  : `Resources uploaded by ${CREATOR_NAME} for ${university} ${course} Semester ${semester} will appear here automatically.`}
              </p>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={clearAllFilters}
                >
                  Reset All Filters
                </Button>
              )}
            </div>
          )}
        </section>

        {/* Important & Repeated Questions Section */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-500" />
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Important & Repeated Examination Questions
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Repetitions are verified from source question papers by{" "}
                {CREATOR_NAME}. No future exam predictions are made.
              </p>
            </div>
          </div>

          {questions.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {questions.map((iq) => (
                <ImportantQuestionCard
                  key={iq._id}
                  item={iq}
                  onPreview={(opts) => setViewer({ open: true, ...opts })}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0c1b30] dark:text-slate-400">
              <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                <GraduationCap className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Verified Question Bank</span>
              </div>
              <p className="mt-1 text-xs">
                No verified repeated questions added for this selection yet. Once
                added from source question papers in the admin panel, questions
                with appeared years, repetition counts, and solutions will
                display here.
              </p>
            </div>
          )}
        </section>

        {/* Recently Uploaded Materials */}
        {recentResources.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-700 dark:text-blue-400" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Recently Uploaded Study Materials
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recentResources.map((res) => (
                <ResourceCard
                  key={`recent-${res._id}`}
                  resource={res}
                  onPreview={(opts) => setViewer({ open: true, ...opts })}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <FooterSection
        contactEmail={initialSettings.contactEmail}
        disclaimerText={initialSettings.disclaimerText || DISCLAIMER_TEXT}
      />

      <PdfViewerModal
        viewer={viewer}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}
