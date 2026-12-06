"use client";

import * as React from "react";
import { Flag, KeyRound, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import type { CourseItem, SubjectItem } from "@/types/noteved";

interface ReportItem {
  resourceTitle?: string;
  reason: string;
  details: string;
  reporterEmail?: string;
  reportedAt: string;
}

interface AcademicSettingsTabProps {
  courses: CourseItem[];
  subjects: SubjectItem[];
  teacherNames: string[];
  examYears: string[];
  contactEmail: string;
  disclaimerText: string;
  reports: ReportItem[];
  onRefresh: () => void;
}

export function AcademicSettingsTab({
  courses,
  subjects,
  teacherNames,
  examYears,
  contactEmail,
  disclaimerText,
  reports,
  onRefresh,
}: AcademicSettingsTabProps) {
  const [newUniversity, setNewUniversity] = React.useState("AKTU");
  const [newCourse, setNewCourse] = React.useState("");
  const [newCourseFull, setNewCourseFull] = React.useState("");

  const [semCourseId, setSemCourseId] = React.useState(courses[0]?._id || "");
  const [newSem, setNewSem] = React.useState("2");

  const [subUniversity, setSubUniversity] = React.useState(
    courses[0]?.university || "AKTU"
  );
  const [subCourse, setSubCourse] = React.useState(courses[0]?.course || "MCA");
  const [subSemester, setSubSemester] = React.useState("1");
  const [subCode, setSubCode] = React.useState("");
  const [subName, setSubName] = React.useState("");

  const [teachersText, setTeachersText] = React.useState(teacherNames.join(", "));
  const [yearsText, setYearsText] = React.useState(examYears.join(", "));
  const [emailInput, setEmailInput] = React.useState(contactEmail);
  const [disclaimerInput, setDisclaimerInput] = React.useState(disclaimerText);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newAdminEmail, setNewAdminEmail] = React.useState("");
  const [newAdminPassword, setNewAdminPassword] = React.useState("");
  const [accountMsg, setAccountMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [accountSaving, setAccountSaving] = React.useState(false);

  React.useEffect(() => {
    setTeachersText(teacherNames.join(", "));
    setYearsText(examYears.join(", "));
    setEmailInput(contactEmail);
    setDisclaimerInput(disclaimerText);
    if (!semCourseId && courses[0]?._id) {
      setSemCourseId(courses[0]._id);
    }
  }, [teacherNames, examYears, contactEmail, disclaimerText, courses, semCourseId]);

  const postAcademic = async (payload: Record<string, unknown>, okText: string) => {
    setFeedback(null);
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Action failed.");
    } else {
      setFeedback(okText);
      onRefresh();
    }
  };

  const deleteItem = async (type: "subject" | "course", id?: string) => {
    if (!id) return;
    const res = await fetch(`/api/admin/academic?type=${type}&id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) onRefresh();
  };

  const handleAccountUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);
    setAccountSaving(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newEmail: newAdminEmail.trim() || undefined,
          newPassword: newAdminPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountMsg({
          type: "error",
          text: data.error || "Unable to update admin credentials.",
        });
      } else {
        setAccountMsg({
          type: "success",
          text: data.message || "Admin credentials updated.",
        });
        setCurrentPassword("");
        setNewAdminPassword("");
        onRefresh();
      }
    } catch {
      setAccountMsg({ type: "error", text: "Network error." });
    } finally {
      setAccountSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
          {feedback}
        </div>
      )}

      {/* Courses & Semesters */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Add New Course / University
          </h3>
          <div className="mt-4 space-y-3">
            <Input
              value={newUniversity}
              onChange={(e) => setNewUniversity(e.target.value)}
              placeholder="University (e.g., AKTU)"
            />
            <Input
              value={newCourse}
              onChange={(e) => setNewCourse(e.target.value)}
              placeholder="Course Short Name (e.g., B.Tech CSE, MBA)"
            />
            <Input
              value={newCourseFull}
              onChange={(e) => setNewCourseFull(e.target.value)}
              placeholder="Full Course Title (Optional)"
            />
            <Button
              size="sm"
              onClick={() => {
                postAcademic(
                  {
                    action: "create_course",
                    university: newUniversity,
                    course: newCourse,
                    courseFullName: newCourseFull,
                    semesters: [1],
                  },
                  `Added course ${newCourse}.`
                );
                setNewCourse("");
                setNewCourseFull("");
              }}
            >
              <Plus className="h-4 w-4" />
              Add Course
            </Button>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Add Semester to Existing Course
            </h4>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <select
                value={semCourseId}
                onChange={(e) => setSemCourseId(e.target.value)}
                className="flex h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#091526]"
              >
                {courses.map((c) => (
                  <option key={c._id || c.course} value={c._id}>
                    {c.university} — {c.course} (Sems: {c.semesters.join(", ")})
                  </option>
                ))}
              </select>
              <Input
                type="number"
                min={1}
                max={12}
                value={newSem}
                onChange={(e) => setNewSem(e.target.value)}
                className="h-9 w-20 text-xs"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  postAcademic(
                    {
                      action: "add_semester",
                      courseId: semCourseId,
                      semester: Number(newSem),
                    },
                    `Added Semester ${newSem}.`
                  )
                }
              >
                Add Sem
              </Button>
            </div>
          </div>
        </div>

        {/* Add Subject */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Add New Subject
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              value={subUniversity}
              onChange={(e) => setSubUniversity(e.target.value)}
              placeholder="University (AKTU)"
            />
            <Input
              value={subCourse}
              onChange={(e) => setSubCourse(e.target.value)}
              placeholder="Course (MCA)"
            />
            <Input
              type="number"
              min={1}
              max={12}
              value={subSemester}
              onChange={(e) => setSubSemester(e.target.value)}
              placeholder="Semester (1)"
            />
            <Input
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="Subject Code (e.g., BMC201)"
            />
            <Input
              className="sm:col-span-2"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Full Subject Name"
            />
          </div>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => {
              postAcademic(
                {
                  action: "create_subject",
                  university: subUniversity,
                  course: subCourse,
                  semester: Number(subSemester),
                  code: subCode,
                  name: subName,
                  order: subjects.length + 1,
                },
                `Added subject ${subCode.toUpperCase()}.`
              );
              setSubCode("");
              setSubName("");
            }}
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </Button>
        </div>
      </div>

      {/* Existing Subjects */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Active Subjects ({subjects.length})
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {subjects.map((sub) => (
            <div
              key={sub._id || sub.code}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Badge variant="navy">{sub.code}</Badge>
                  <span className="text-[11px] text-slate-500">
                    {sub.university} • {sub.course} • Sem {sub.semester}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {sub.name}
                </p>
              </div>
              {sub._id && (
                <button
                  type="button"
                  onClick={() => deleteItem("subject", sub._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                  aria-label={`Delete ${sub.code}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Teacher Names, Exam Years, Website Settings */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Teacher Names, Examination Years & Website Settings
        </h3>
        <div className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Teacher Names (comma-separated)
            </label>
            <Input
              value={teachersText}
              onChange={(e) => setTeachersText(e.target.value)}
              placeholder="Prof. A. K. Sharma, Dr. Neha Verma"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Examination Years (comma-separated)
            </label>
            <Input
              value={yearsText}
              onChange={(e) => setYearsText(e.target.value)}
              placeholder="2025, 2024, 2023, 2022, 2021"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Contact Email
            </label>
            <Input
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Footer Disclaimer Text
            </label>
            <Input
              value={disclaimerInput}
              onChange={(e) => setDisclaimerInput(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            onClick={() =>
              postAcademic(
                {
                  action: "update_settings",
                  teacherNames: teachersText
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                  examYears: yearsText
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                  contactEmail: emailInput,
                  disclaimerText: disclaimerInput,
                },
                "Website settings, teachers, and exam years updated."
              )
            }
          >
            <Save className="h-4 w-4" />
            Save Settings
          </Button>
        </div>
      </div>

      {/* Admin Account Credentials Update */}
      <form
        onSubmit={handleAccountUpdate}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Change Admin Email or Password
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Update the administrator login email or password securely.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Current Password *
            </label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              New Admin Email (Optional)
            </label>
            <Input
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="nitin@noteved.in"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              New Password (Optional, min 8 chars)
            </label>
            <Input
              type="password"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              placeholder="New strong password"
            />
          </div>
        </div>
        {accountMsg && (
          <p
            className={`mt-3 text-xs font-medium ${
              accountMsg.type === "success"
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-rose-700 dark:text-rose-300"
            }`}
          >
            {accountMsg.text}
          </p>
        )}
        <Button
          type="submit"
          size="sm"
          className="mt-4"
          disabled={accountSaving}
        >
          <Save className="h-4 w-4" />
          {accountSaving ? "Updating..." : "Update Admin Login"}
        </Button>
      </form>

      {/* Content Reports from Students */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-amber-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Recent Content Reports ({reports.length})
          </h3>
        </div>
        {reports.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No content reports or feedback submitted yet.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {reports.map((rep, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {rep.reason}
                    {rep.resourceTitle ? ` — ${rep.resourceTitle}` : ""}
                  </span>
                  <span className="text-slate-500">
                    {formatDate(rep.reportedAt)}
                  </span>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {rep.details}
                </p>
                {rep.reporterEmail && (
                  <p className="mt-1 text-slate-400">From: {rep.reporterEmail}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
