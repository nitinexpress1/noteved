"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpenCheck, Flag, Lock, Mail, Scale, ShieldAlert } from "lucide-react";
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
import {
  CREATOR_NAME,
  DISCLAIMER_TEXT,
  FOOTER_QUOTE,
  SITE_NAME,
} from "@/lib/constants";

interface FooterSectionProps {
  contactEmail?: string;
  disclaimerText?: string;
}

export function FooterSection({
  contactEmail = "contact@noteved.in",
  disclaimerText = DISCLAIMER_TEXT,
}: FooterSectionProps) {
  const [policyOpen, setPolicyOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reason, setReason] = React.useState("Content / Copyright Report");
  const [resourceTitle, setResourceTitle] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [reporterEmail, setReporterEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const currentYear = new Date().getFullYear();

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          resourceTitle,
          details,
          reporterEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Unable to submit report.",
        });
      } else {
        setFeedback({
          type: "success",
          text: data.message || "Report submitted successfully.",
        });
        setDetails("");
        setResourceTitle("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-16 border-t border-slate-200 bg-[#0B192C] text-slate-200 dark:border-slate-800 dark:bg-[#050c17]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-lg space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <BookOpenCheck className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold tracking-tight text-white">
                {SITE_NAME}
              </span>
            </div>
            <p className="text-sm font-medium text-blue-100">
              &ldquo;{FOOTER_QUOTE}&rdquo;
            </p>
            <p className="text-xs text-slate-300">
              Created with dedication by{" "}
              <span className="font-semibold text-white">{CREATOR_NAME}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`mailto:${contactEmail}?subject=NoteVed%20Inquiry`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10"
            >
              <Mail className="h-3.5 w-3.5 text-blue-300" />
              Contact
            </a>
            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5 text-blue-300" />
              Copyright Policy
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setReportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5 text-amber-300" />
              Report Content
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-1.5 leading-relaxed">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{disclaimerText}</span>
          </p>
          <div className="flex shrink-0 items-center gap-4 text-slate-300">
            <span>
              Copyright © {currentYear} {SITE_NAME}.
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-white"
            >
              <Lock className="h-3 w-3" />
              Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Copyright Policy Modal */}
      <Dialog open={policyOpen} onOpenChange={setPolicyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copyright & Attribution Policy</DialogTitle>
            <DialogDescription>
              {SITE_NAME} — Created by {CREATOR_NAME}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              All study notes, solved question papers, and reference PDFs on{" "}
              <strong>{SITE_NAME}</strong> are curated strictly for academic
              examination preparation and non-commercial student learning.
            </p>
            <p>
              Teacher notes preserve original faculty attribution and are
              published only when sharing is authorized. Authorized modified
              PDFs carry the <code>NitinNotes | Created by Nitin Pal</code>{" "}
              watermark for archival integrity.
            </p>
            <p>
              If you are a faculty member, author, or rights holder and would
              like any material updated, attributed, or removed, please use the{" "}
              <strong>Report Content</strong> option or email{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium text-blue-600 underline dark:text-blue-400"
              >
                {contactEmail}
              </a>
              .
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Content Report / Contact Modal */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Content or Contact Admin</DialogTitle>
            <DialogDescription>
              Submit a takedown request, broken link report, or feedback to{" "}
              {CREATOR_NAME}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Reason
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#091526] dark:text-slate-100"
              >
                <option value="Content / Copyright Report">
                  Content / Copyright Report
                </option>
                <option value="Broken or Wrong PDF">Broken or Wrong PDF</option>
                <option value="Incorrect Subject / Metadata">
                  Incorrect Subject / Metadata
                </option>
                <option value="General Feedback / Request">
                  General Feedback / Request
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Resource Title (Optional)
              </label>
              <Input
                value={resourceTitle}
                onChange={(e) => setResourceTitle(e.target.value)}
                placeholder="e.g., BMC102 Unit 2 Teacher Notes"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Details
              </label>
              <Textarea
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe the issue or request clearly..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Your Email (Optional)
              </label>
              <Input
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="student@example.com"
              />
            </div>

            {feedback && (
              <p
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                }`}
              >
                {feedback.text}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Report"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
