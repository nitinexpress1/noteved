"use client";

import * as React from "react";
import {
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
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
import { RESOURCE_CATEGORIES, type ResourceCategory } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceItem, SubjectItem } from "@/types/noteved";

interface ManageResourcesTabProps {
  subjects: SubjectItem[];
  onChanged: () => void;
  onPreview: (opts: {
    title: string;
    subtitle: string;
    previewUrl: string;
    downloadUrl: string;
  }) => void;
}

export function ManageResourcesTab({
  subjects,
  onChanged,
  onPreview,
}: ManageResourcesTabProps) {
  const [resources, setResources] = React.useState<ResourceItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [filterSubject, setFilterSubject] = React.useState("ALL");
  const [filterCategory, setFilterCategory] = React.useState("ALL");

  const [editing, setEditing] = React.useState<ResourceItem | null>(null);
  const [editSaving, setEditSaving] = React.useState(false);
  const [replacementFile, setReplacementFile] = React.useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ResourceItem | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const loadResources = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (filterSubject !== "ALL") params.set("subjectCode", filterSubject);
      if (filterCategory !== "ALL") params.set("category", filterCategory);
      const res = await fetch(`/api/admin/resources?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setResources(data.resources || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, filterSubject, filterCategory]);

  React.useEffect(() => {
    const timer = setTimeout(loadResources, 200);
    return () => clearTimeout(timer);
  }, [loadResources]);

  const togglePublish = async (item: ResourceItem) => {
    const res = await fetch(`/api/admin/resources/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !item.published }),
    });
    if (res.ok) {
      await loadResources();
      onChanged();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditSaving(true);
    try {
      let pdfPayload: Record<string, unknown> = {};
      if (replacementFile) {
        const uploaded = await uploadAdminPdf(replacementFile, {
          watermark: editing.permissionStatus === "authorized_watermark",
          folder: "noteved/pdfs",
        });
        pdfPayload = {
          pdfUrl: uploaded.pdfUrl,
          originalPdfUrl: uploaded.originalPdfUrl,
          cloudinaryPublicId: uploaded.cloudinaryPublicId,
          originalCloudinaryPublicId: uploaded.originalCloudinaryPublicId,
          fileSize: uploaded.fileSize,
          isWatermarked: uploaded.isWatermarked,
        };
      }

      const res = await fetch(`/api/admin/resources/${editing._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editing.title,
          description: editing.description,
          category: editing.category,
          unit: editing.unit || "",
          teacherName: editing.teacherName || "",
          academicSession: editing.academicSession || "",
          examYear: editing.examYear || "",
          examSession: editing.examSession || "",
          attribution: editing.attribution || "",
          published: editing.published,
          ...pdfPayload,
        }),
      });

      if (res.ok) {
        setEditing(null);
        setReplacementFile(null);
        await loadResources();
        onChanged();
      }
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/resources/${deleteTarget._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        await loadResources();
        onChanged();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0c1b30]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Manage Uploaded Resources
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search, edit metadata, replace PDF files, toggle publish state, or delete resources.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Showing {resources.length} resource{resources.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, code, teacher..."
            className="pl-9"
          />
        </div>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
        >
          <option value="ALL">All Subjects</option>
          {subjects.map((sub) => (
            <option key={`${sub.code}-${sub.semester}`} value={sub.code}>
              {sub.code} — {sub.name}
            </option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#091526]"
        >
          <option value="ALL">All Categories</option>
          {RESOURCE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Resource Table / List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Loading resources...
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
          No resources found matching these filters.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {resources.map((res) => (
            <div
              key={res._id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="navy">{res.subjectCode}</Badge>
                  <Badge variant="default">{res.category}</Badge>
                  <Badge variant={res.published ? "success" : "warning"}>
                    {res.published ? "Published" : "Draft"}
                  </Badge>
                  {res.isWatermarked && (
                    <Badge variant="secondary">Watermarked</Badge>
                  )}
                </div>
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {res.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {res.university} • {res.course} Sem {res.semester} •{" "}
                  {formatBytes(res.fileSize)} • {res.downloadCount} downloads •{" "}
                  {formatDate(res.createdAt)}
                  {res.teacherName ? ` • ${res.teacherName}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onPreview({
                      title: res.title,
                      subtitle: `${res.subjectCode} • ${res.category}`,
                      previewUrl: `/api/resources/${res._id}/file?kind=paper`,
                      downloadUrl: `/api/resources/${res._id}/file?kind=paper&download=1`,
                    })
                  }
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => togglePublish(res)}
                >
                  {res.published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Unpublish
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Publish
                    </>
                  )}
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setReplacementFile(null);
                    setEditing({ ...res });
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Button>

                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeleteTarget(res)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Resource Modal */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Study Resource</DialogTitle>
            <DialogDescription>
              Update metadata or replace the uploaded PDF file.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold">Title</label>
                <Input
                  required
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Category
                  </label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as ResourceCategory,
                      })
                    }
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
                  <label className="mb-1 block text-xs font-semibold">
                    Unit
                  </label>
                  <Input
                    value={editing.unit || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, unit: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Teacher Name
                  </label>
                  <Input
                    value={editing.teacherName || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, teacherName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Exam Year
                  </label>
                  <Input
                    value={editing.examYear || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, examYear: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Description
                </label>
                <Textarea
                  value={editing.description || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="text-xs font-semibold">Replace PDF File (Optional)</p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700">
                  <FileUp className="h-3.5 w-3.5 text-blue-600" />
                  {replacementFile
                    ? replacementFile.name
                    : "Select new PDF to replace current file"}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) =>
                      setReplacementFile(e.target.files?.[0] || null)
                    }
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={editSaving}>
                  {editSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Resource Permanently?</DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <strong>{deleteTarget?.title}</strong> and its stored PDF files
              from NoteVed.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
