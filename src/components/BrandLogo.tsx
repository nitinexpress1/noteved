import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export function BrandLogo({
  href = "/",
  showTagline = false,
}: {
  href?: string;
  showTagline?: boolean;
}) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B192C] text-white shadow-sm transition-transform duration-200 group-hover:scale-105 dark:bg-blue-600">
        <BookOpenCheck className="h-5 w-5" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold tracking-tight text-[#0B192C] dark:text-white">
          Note<span className="text-blue-700 dark:text-blue-400">Ved</span>
        </span>
        {showTagline && (
          <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
            {SITE_TAGLINE}
          </span>
        )}
      </span>
      <span className="sr-only">{SITE_NAME}</span>
    </Link>
  );
}
