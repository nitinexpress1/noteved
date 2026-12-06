"use client";

import * as React from "react";
import {
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { uploadAdminPdf } from "@/lib/admin-upload-client";
import {
  DEFAULT_EXAM_YEARS,
  PERMISSION_STATUSES,
  RESOURCE_CATEGORIES,
  WATERMARK_TEXT,
  type PermissionStatus,
  type ResourceCategory,
} from "@/lib/constants";
import { formatBytes } from "@/lib/utils";
import type { CourseItem, SubjectItem } from "@/types/noteved";

interface UploadResourceFormProps {
  courses: CourseItem[];
  subjects: SubjectItem[];
  teacherNames: string[];
  examYears: string[];
  onUploaded: () => void;
}

interface QueuedFile {
  id: string;
  file: File;
  customTitle: string;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

export function UploadResourceForm({
  courses,
  subjects,
  teacherNames,
  examYears,
  onUploaded,
}: UploadResourceFormProps) {
  const universities = React.useMemo(
    () => Array.from(new Set(courses.map((c) => c.university))),
    [courses]
  );

  const [university, setUniversity] = React.useState(universities[0] || "AKTU");
  const availableCourses = React.useMemo(
    () => courses.filter((c) => c.university === university),
    [courses, university]
  );
  const [course, setCourse] = React.useState(availableCourses[0]?.course || "MCA");
  const availableSemesters = React.useMemo(() => {
    const found = availableCourses.find((c) => c.course === course);
    return found?.semesters?.length ? found.semesters : [1];
  }, [availableCourses, course]);
  const [semester, setSemester] = React.useState<number>(availableSemesters[0] || 1);

  const filteredSubjects = React.useMemo(
    () =>
      subjects.filter(
        (s) =>
          s.university === university &&
          s.course === course &&
          Number(s.semester) === Number(semester)
      ),
    [subjects, university, course, semester]
  );

  const [subjectCode, setSubjectCode] = React.useState(
    filteredSubjects[0]?.code || "BMC101"
  );
  const [subjectName, setSubjectName] = React.useState(
    filteredSubjects[0]?.name || "Fundamentals of Computers and Emerging Technologies"
  );

  React.useEffect(() => {
    if (filteredSubjects.length > 0) {
      const match = filteredSubjects.find((s) => s.code === subjectCode);
      if (match) {
        setSubjectName(match.name);
      } else {
        setSubjectCode(filteredSubjects[0].code);
        setSubjectName(filteredSubjects[0].name);
      }
    }
  }, [filteredSubjects, subjectCode]);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState<ResourceCategory>("Complete Notes");
  const [unit, setUnit] = React.useState("");
  const [teacherName, setTeacherName] = React.useState("");
  const [academicSession, setAcademicSession] = React.useState("");
  const [examYear, setExamYear] = React.useState("");
  const [examSession, setExamSession] = React.useState("");
  const [tagsInput, setTagsInput] = React.useState("");
  const [attribution, setAttribution] = React.useState("");
  const [permissionStatus, setPermissionStatus] =
    React.useState<PermissionStatus>("authorized_watermark");
  const [published, setPublished] = React.useState(true);

  const [queuedFiles, setQueuedFiles] = React.useState<QueuedFile[]>([]);
  const [solutionFile, setSolutionFile] = React.useState<File | null>(null);
  const [solutionProgress, setSolutionProgress] = React.useState(0);
  const [dragActive, setDragActive] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const addFiles = (filesList: FileList | File[]) => {
    const incoming = Array.from(filesList).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (incoming.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Only valid .pdf files can be added.",
      });
      return;
    }

    setStatusMessage(null);
    setQueuedFiles((prev) => [
      ...prev,
      ...incoming.map((f) => ({
        id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        customTitle: f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "),
        progress: 0,
        status: "pending" as const,
      })),
    ]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setQueuedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queuedFiles.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Please select or drag-and-drop at least one PDF file.",
      });
      return;
    }
    if (permissionStatus === "pending" && published) {
      setStatusMessage({
        type: "error",
        text: "Materials pending permission cannot be published yet. Uncheck Publish or confirm authorization.",
      });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    const shouldWatermark = permissionStatus === "authorized_watermark";
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      // Upload optional solution PDF once if attached (single-paper PYQ flow)
      let solutionMeta: {
        solutionPdfUrl?: string;
        solutionOriginalPdfUrl?: string;
        solutionCloudinaryPublicId?: string;
        solutionOriginalCloudinaryPublicId?: string;
        solutionFileSize?: number;
      } = {};

      if (solutionFile && queuedFiles.length === 1) {
        const solUploaded = await uploadAdminPdf(solutionFile, {
          watermark: shouldWatermark,
          folder: "noteved/solutions",
          onProgress: (p) => setSolutionProgress(p),
        });
        solutionMeta = {
          solutionPdfUrl: solUploaded.pdfUrl,
          solutionOriginalPdfUrl: solUploaded.originalPdfUrl,
          solutionCloudinaryPublicId: solUploaded.cloudinaryPublicId,
          solutionOriginalCloudinaryPublicId:
            solUploaded.originalCloudinaryPublicId,
          solutionFileSize: solUploaded.fileSize,
        };
      }

      let successCount = 0;

      for (const item of queuedFiles) {
        if (item.status === "done") continue;

        setQueuedFiles((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "uploading", progress: 5 } : q
          )
        );

        try {
          const uploaded = await uploadAdminPdf(item.file, {
            watermark: shouldWatermark,
            folder: "noteved/pdfs",
            onProgress: (pct) => {
              setQueuedFiles((prev) =>
                prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q))
              );
            },
          });

          const finalTitle =
            queuedFiles.length === 1 && title.trim()
              ? title.trim()
              : title.trim()
                ? `${title.trim()} — ${item.customTitle}`
                : item.customTitle;

          const createRes = await fetch("/api/admin/resources", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: finalTitle,
              description,
              university,
              course,
              semester,
              subject: subjectName,
              subjectCode,
              category,
              unit,
              teacherName,
              academicSession,
              examYear,
              examSession,
              tags: parsedTags,
              pdfUrl: uploaded.pdfUrl,
              originalPdfUrl: uploaded.originalPdfUrl,
              cloudinaryPublicId: uploaded.cloudinaryPublicId,
              originalCloudinaryPublicId: uploaded.originalCloudinaryPublicId,
              fileSize: uploaded.fileSize,
              ...solutionMeta,
              attribution: attribution || teacherName,
              permissionStatus,
              isWatermarked: uploaded.isWatermarked,
              published,
            }),
          });

          const createData = await createRes.json();
          if (!createRes.ok) {
            throw new Error(createData.error || "Failed to save resource metadata.");
          }

          successCount += 1;
          setQueuedFiles((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: "done", progress: 100 } : q
            )
          );
        } catch (err) {
          const msg = (err as Error).message || "Upload failed";
          setQueuedFiles((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: "error", error: msg } : q
            )
          );
        }
      }

      if (successCount > 0) {
        setStatusMessage({
          type: "success",
          text: `${successCount} study material${successCount > 1 ? "s" : ""} uploaded and ${published ? "published to NoteVed" : "saved as draft"}.`,
        });
        setTitle("");
        setDescription("");
        setSolutionFile(null);
        setSolutionProgress(0);
        setQueuedFiles((prev) => prev.filter((q) => q.status === "error"));
        onUploaded();
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: (err as Error).message || "Upload failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const yearOptions = examYears.length ? examYears : DEFAULT_EXAM_YEARS;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Upload Study Materials
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          One unified form for notes, teacher notes, solved PYQs, syllabus, practical files, and sample papers. Authorized PDFs are watermarked automatically with{" "}
          <code className="font-mono text-blue-700 dark:text-blue-300">
            {WATERMARK_TEXT}
          </code>
          .
        </p>
      </div>

      {/* Academic Mapping */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            University *
          </label>
          <select
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
          >
            {universities.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Course *
          </label>
          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
          >
            {availableCourses.map((c) => (
              <option key={c.course} value={c.course}>
                {c.course}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Semester *
          </label>
          <select
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
          >
            {availableSemesters.map((sem) => (
              <option key={sem} value={sem}>
                Semester {sem}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Subject & Code *
          </label>
          <select
            value={subjectCode}
            onChange={(e) => {
              const code = e.target.value;
              setSubjectCode(code);
              const found = filteredSubjects.find((s) => s.code === code);
              if (found) setSubjectName(found.name);
            }}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
          >
            {filteredSubjects.map((sub) => (
              <option key={sub.code} value={sub.code}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Resource Metadata */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Resource Title {queuedFiles.length > 1 ? "(Optional prefix for batch)" : "*"}
          </label>
          <Input
            required={queuedFiles.length <= 1}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Unit 1 Complete Notes — Computer Fundamentals"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Resource Category *
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ResourceCategory)}
            className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
          >
            {RESOURCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Unit Number (Optional)
          </label>
          <Input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="e.g., Unit 1 or Units 1-5"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Teacher Name (Optional)
          </label>
          <Input
            list="noteved-teacher-list"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder="e.g., Prof. A. K. Sharma"
          />
          <datalist id="noteved-teacher-list">
            {teacherNames.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Academic Session (Optional)
          </label>
          <Input
            value={academicSession}
            onChange={(e) => setAcademicSession(e.target.value)}
            placeholder="e.g., 2025-26"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Examination Year (Optional)
          </label>
          <Input
            list="noteved-year-list"
            value={examYear}
            onChange={(e) => setExamYear(e.target.value)}
            placeholder="e.g., 2025"
          />
          <datalist id="noteved-year-list">
            {yearOptions.map((y) => (
              <option key={y} value={y} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Examination Session (Optional)
          </label>
          <Input
            value={examSession}
            onChange={(e) => setExamSession(e.target.value)}
            placeholder="e.g., Odd Semester / Dec 2024"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Important Tags (comma-separated)
          </label>
          <Input
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., pointers, recursion, aktu, important"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Description (Optional)
          </label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief overview of topics covered in this PDF..."
          />
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Source Attribution (Optional)
            </label>
            <Input
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              placeholder="Preserves original teacher/author credit"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Permission to Publish & Watermark *
            </label>
            <select
              value={permissionStatus}
              onChange={(e) =>
                setPermissionStatus(e.target.value as PermissionStatus)
              }
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
            >
              {PERMISSION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "authorized_watermark"
                    ? "Authorized — Apply NoteVed Watermark"
                    : status === "authorized_no_modify"
                      ? "Authorized — Publish Without Modifying PDF"
                      : "Pending Permission (Draft Only)"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Drag and Drop Multi-PDF Upload Zone */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
          PDF File Upload (Supports Single & Multiple PDFs up to 25 MB each) *
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            dragActive
              ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30"
              : "border-slate-300 bg-slate-50/60 hover:border-blue-400 dark:border-slate-700 dark:bg-[#081322]"
          }`}
        >
          <UploadCloud className="h-10 w-10 text-blue-600 dark:text-blue-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-white">
            Drag & drop PDF files here, or click to browse
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Multiple PDFs supported • Automatic diagonal watermark:{" "}
            {WATERMARK_TEXT}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {queuedFiles.length > 0 && (
          <div className="mt-3 space-y-2">
            {queuedFiles.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-[#081322]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.file.name} ({formatBytes(item.file.size)})
                      </p>
                      {queuedFiles.length > 1 && (
                        <Input
                          value={item.customTitle}
                          onChange={(e) =>
                            setQueuedFiles((prev) =>
                              prev.map((q) =>
                                q.id === item.id
                                  ? { ...q, customTitle: e.target.value }
                                  : q
                              )
                            )
                          }
                          className="mt-1.5 h-8 text-xs"
                          placeholder="Title for this PDF"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.status === "done" && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                    {item.status === "uploading" && (
                      <span className="text-xs font-medium text-blue-600">
                        {item.progress}%
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => removeFile(item.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                      aria-label="Remove file"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {(item.status === "uploading" || item.progress > 0) && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-blue-600 transition-all duration-200"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {item.error && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {item.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Optional Solved Paper PDF (for PYQs / Sample Papers when uploading 1 paper) */}
      {queuedFiles.length <= 1 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#081322]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Attach Solved Question Paper PDF (Optional — for PYQs / Sample Papers)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Students get separate Preview & Download buttons for both the original paper and solution.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0c1b30] dark:text-slate-200">
              <FileUp className="h-3.5 w-3.5 text-blue-600" />
              {solutionFile ? solutionFile.name : "Choose Solution PDF"}
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => setSolutionFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          {solutionProgress > 0 && solutionProgress < 100 && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${solutionProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Publish Toggle + Submit */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Switch
            checked={published}
            onCheckedChange={setPublished}
            id="publish-switch"
          />
          <label
            htmlFor="publish-switch"
            className="text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {published ? "Publish immediately to student site" : "Save as unpublished draft"}
          </label>
        </div>

        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing & Uploading...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Upload & Save Resource
            </>
          )}
        </Button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            statusMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          }`}
        >
          {statusMessage.text}
        </div>
      )}
    </form>
  );
}
