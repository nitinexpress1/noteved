"use client";

import * as React from "react";
import { FileUp, Flame, Loader2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { uploadAdminPdf } from "@/lib/admin-upload-client";
import { PRIORITY_LEVELS, type PriorityLevel } from "@/lib/constants";
import type { ImportantQuestionItem, SubjectItem } from "@/types/noteved";

interface ImportantQuestionsTabProps {
  subjects: SubjectItem[];
  onChanged: () => void;
}

export function ImportantQuestionsTab({
  subjects,
  onChanged,
}: ImportantQuestionsTabProps) {
  const [questions, setQuestions] = React.useState<ImportantQuestionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [subjectCode, setSubjectCode] = React.useState(
    subjects[0]?.code || "BMC101"
  );
  const [unit, setUnit] = React.useState("");
  const [question, setQuestion] = React.useState("");
  const [marks, setMarks] = React.useState("7");
  const [appearedYearsText, setAppearedYearsText] = React.useState("");
  const [repetitions, setRepetitions] = React.useState("1");
  const [priority, setPriority] = React.useState<PriorityLevel>("Very Important");
  const [verifiedSource, setVerifiedSource] = React.useState("");
  const [detailedAnswer, setDetailedAnswer] = React.useState("");
  const [solutionFile, setSolutionFile] = React.useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<ImportantQuestionItem | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const loadQuestions = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/important-questions");
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const subjectObj =
        subjects.find((s) => s.code === subjectCode) || subjects[0];
      const years = appearedYearsText
        .split(",")
        .map((y) => y.trim())
        .filter(Boolean);

      let solutionPdfUrl = "";
      let solutionOriginalPdfUrl = "";
      let solutionCloudinaryPublicId = "";

      if (solutionFile) {
        const uploaded = await uploadAdminPdf(solutionFile, {
          watermark: true,
          folder: "noteved/question-solutions",
        });
        solutionPdfUrl = uploaded.pdfUrl;
        solutionOriginalPdfUrl = uploaded.originalPdfUrl;
        solutionCloudinaryPublicId = uploaded.cloudinaryPublicId;
      }

      const res = await fetch("/api/admin/important-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          university: subjectObj?.university || "AKTU",
          course: subjectObj?.course || "MCA",
          semester: subjectObj?.semester || 1,
          subject: subjectObj?.name || subjectCode,
          subjectCode,
          unit,
          question,
          marks: Number(marks) || 7,
          appearedYears: years,
          repetitions: Number(repetitions) || Math.max(1, years.length),
          priority,
          detailedAnswer,
          verifiedSource,
          solutionPdfUrl,
          solutionOriginalPdfUrl,
          solutionCloudinaryPublicId,
          isWatermarked: Boolean(solutionPdfUrl),
          published: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Failed to add question.");
      } else {
        setQuestion("");
        setDetailedAnswer("");
        setAppearedYearsText("");
        setVerifiedSource("");
        setSolutionFile(null);
        setMessage("Important question added successfully.");
        await loadQuestions();
        onChanged();
      }
    } catch (err) {
      setMessage((err as Error).message || "Failed to add question.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(
      `/api/admin/important-questions/${deleteTarget._id}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDeleteTarget(null);
      await loadQuestions();
      onChanged();
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Add Verified Important / Repeated Question
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter only questions and repetitions verified from source question papers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Subject *</label>
            <select
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
            >
              {subjects.map((sub) => (
                <option key={`${sub.code}-${sub.semester}`} value={sub.code}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Unit</label>
            <Input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g., Unit 2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Marks</label>
            <Input
              type="number"
              min={1}
              max={100}
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Priority *</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
            >
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Question *</label>
          <Textarea
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Explain the difference between RISC and CISC."
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Appeared Years (comma-separated)
            </label>
            <Input
              value={appearedYearsText}
              onChange={(e) => setAppearedYearsText(e.target.value)}
              placeholder="e.g., 2022, 2023, 2025"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Number of Repetitions *
            </label>
            <Input
              type="number"
              min={1}
              max={50}
              value={repetitions}
              onChange={(e) => setRepetitions(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Verified Source Papers (Optional)
            </label>
            <Input
              value={verifiedSource}
              onChange={(e) => setVerifiedSource(e.target.value)}
              placeholder="e.g., AKTU Odd Sem Papers 2022-25"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Detailed Answer (Optional)
          </label>
          <Textarea
            value={detailedAnswer}
            onChange={(e) => setDetailedAnswer(e.target.value)}
            placeholder="Write a clear, exam-ready explanation or key points..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium dark:border-slate-700">
            <FileUp className="h-3.5 w-3.5 text-blue-600" />
            {solutionFile ? solutionFile.name : "Attach Solution PDF (Optional)"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => setSolutionFile(e.target.files?.[0] || null)}
            />
          </label>

          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add Question
              </>
            )}
          </Button>
        </div>

        {message && (
          <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
            {message}
          </p>
        )}
      </form>

      {/* Existing Questions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Saved Important Questions ({questions.length})
        </h3>
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No important questions added yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {questions.map((iq) => (
              <div
                key={iq._id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="navy">{iq.subjectCode}</Badge>
                    <Badge variant="warning">
                      <Flame className="h-3 w-3" />
                      {iq.priority} ({iq.repetitions}x)
                    </Badge>
                    {iq.appearedYears?.length > 0 && (
                      <span className="text-xs text-slate-500">
                        Years: {iq.appearedYears.join(", ")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {iq.question}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeleteTarget(iq)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Question?</DialogTitle>
            <DialogDescription>
              This will permanently remove this important question and its
              attached solution PDF (if any).
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
