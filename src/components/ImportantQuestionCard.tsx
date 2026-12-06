"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Flame,
  Layers,
  Repeat,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ImportantQuestionItem } from "@/types/noteved";

interface ImportantQuestionCardProps {
  item: ImportantQuestionItem;
  onPreview: (opts: {
    title: string;
    subtitle: string;
    previewUrl: string;
    downloadUrl: string;
  }) => void;
}

export function ImportantQuestionCard({
  item,
  onPreview,
}: ImportantQuestionCardProps) {
  const [expanded, setExpanded] = React.useState(false);

  const priorityVariant =
    item.priority === "Very Important"
      ? "danger"
      : item.priority === "Important"
        ? "warning"
        : "secondary";

  const previewUrl = `/api/resources/${item._id}/file?source=question`;
  const downloadUrl = `/api/resources/${item._id}/file?source=question&download=1`;

  return (
    <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-blue-300 dark:border-slate-800 dark:bg-[#0c1b30] dark:hover:border-blue-700/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="navy">{item.subjectCode}</Badge>
          {item.unit && (
            <Badge variant="secondary">
              <Layers className="h-3 w-3" />
              {item.unit}
            </Badge>
          )}
          {item.marks && (
            <Badge variant="secondary">{item.marks} Marks</Badge>
          )}
          <Badge variant={priorityVariant}>
            <Flame className="h-3 w-3" />
            {item.priority}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-300">
          <Repeat className="h-3.5 w-3.5" />
          <span>Repeated {item.repetitions}x</span>
        </div>
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-white">
        {item.question}
      </h3>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        {item.appearedYears?.length > 0 && (
          <span>
            <strong className="font-semibold">Appeared in:</strong>{" "}
            {item.appearedYears.join(", ")}
          </span>
        )}
        {item.verifiedSource && (
          <span className="text-slate-500 dark:text-slate-400">
            Verified from: {item.verifiedSource}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        {item.detailedAnswer && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Hide Answer
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                View Detailed Answer
              </>
            )}
          </Button>
        )}

        {item.solutionPdfUrl && (
          <>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                onPreview({
                  title: `${item.subjectCode} — Solution PDF`,
                  subtitle: item.question.slice(0, 70),
                  previewUrl,
                  downloadUrl,
                })
              }
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Solution PDF
            </Button>
            <Button size="sm" asChild>
              <a href={downloadUrl} download>
                <Download className="h-3.5 w-3.5" />
                Download Solution
              </a>
            </Button>
          </>
        )}
      </div>

      {expanded && item.detailedAnswer && (
        <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-700/80 dark:bg-[#081322] dark:text-slate-200">
          {item.detailedAnswer}
        </div>
      )}
    </article>
  );
}
