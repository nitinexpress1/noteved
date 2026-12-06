"use client";

import * as React from "react";
import {
  Calendar,
  Check,
  Download,
  Eye,
  FileText,
  GraduationCap,
  HardDrive,
  Layers,
  Share2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceItem } from "@/types/noteved";

interface ResourceCardProps {
  resource: ResourceItem;
  onPreview: (opts: {
    title: string;
    subtitle: string;
    previewUrl: string;
    downloadUrl: string;
  }) => void;
}

export function ResourceCard({ resource, onPreview }: ResourceCardProps) {
  const [copied, setCopied] = React.useState(false);

  const paperPreviewUrl = `/api/resources/${resource._id}/file?kind=paper`;
  const paperDownloadUrl = `/api/resources/${resource._id}/file?kind=paper&download=1`;
  const solutionPreviewUrl = `/api/resources/${resource._id}/file?kind=solution`;
  const solutionDownloadUrl = `/api/resources/${resource._id}/file?kind=solution&download=1`;

  const hasSolutionPdf = Boolean(resource.solutionPdfUrl);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?resource=${resource._id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${resource.title} — NoteVed`,
          text: `${resource.subjectCode} (${resource.subject}) on NoteVed`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore clipboard unavailability
      }
    }
  };

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-[#0c1b30] dark:hover:border-blue-700/70">
      <div>
        {/* Top Row: PDF Icon + Category + Subject Code */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-100 dark:bg-blue-950/70 dark:text-blue-300 dark:ring-blue-900/60">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="navy">{resource.subjectCode}</Badge>
                <Badge variant="default">{resource.category}</Badge>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700/80 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            title="Share resource link"
            aria-label="Share resource"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Title & Subject Name */}
        <h3 className="mt-3.5 text-base font-semibold leading-snug text-slate-900 dark:text-white">
          {resource.title}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
          <span className="truncate">{resource.subject}</span>
        </p>

        {resource.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {resource.description}
          </p>
        )}

        {/* Metadata Pills */}
        <div className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          {resource.unit && (
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-slate-400" />
              {resource.unit}
            </span>
          )}
          {resource.teacherName && (
            <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 font-medium">
              <UserCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {resource.teacherName}
              {resource.academicSession ? ` (${resource.academicSession})` : ""}
            </span>
          )}
          {resource.examYear && (
            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
              <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Exam {resource.examYear}
              {resource.examSession ? ` • ${resource.examSession}` : ""}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <HardDrive className="h-3.5 w-3.5 text-slate-400" />
            {formatBytes(resource.fileSize)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {formatDate(resource.createdAt)}
          </span>
        </div>

        {/* Attribution & Watermark */}
        {(resource.attribution || resource.isWatermarked) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            {resource.attribution && (
              <span>Source: {resource.attribution}</span>
            )}
            {resource.isWatermarked && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                NitinNotes Watermarked
              </span>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 dark:border-slate-800/80">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() =>
              onPreview({
                title: hasSolutionPdf
                  ? `${resource.title} (Question Paper)`
                  : resource.title,
                subtitle: `${resource.subjectCode} • ${resource.category}`,
                previewUrl: paperPreviewUrl,
                downloadUrl: paperDownloadUrl,
              })
            }
          >
            <Eye className="h-3.5 w-3.5" />
            {hasSolutionPdf ? "Preview Paper" : "Preview"}
          </Button>
          <Button size="sm" className="flex-1" asChild>
            <a href={paperDownloadUrl} download>
              <Download className="h-3.5 w-3.5" />
              {hasSolutionPdf ? "Download Paper" : "Download PDF"}
            </a>
          </Button>
        </div>

        {hasSolutionPdf && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1"
              onClick={() =>
                onPreview({
                  title: `${resource.title} (Solved Paper)`,
                  subtitle: `${resource.subjectCode} • Solution PDF`,
                  previewUrl: solutionPreviewUrl,
                  downloadUrl: solutionDownloadUrl,
                })
              }
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Solution
            </Button>
            <Button size="sm" variant="accent" className="flex-1" asChild>
              <a href={solutionDownloadUrl} download>
                <Download className="h-3.5 w-3.5" />
                Download Solution
              </a>
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
