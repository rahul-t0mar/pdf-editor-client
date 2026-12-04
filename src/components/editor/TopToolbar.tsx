"use client";

import React, { useState } from "react";
import {
  Check,
  Cloud,
  Cookie,
  Download,
  FileUp,
  FolderOpen,
  Loader2,
  Redo2,
  Sparkles,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import type { DeviceSession } from "@/types/editor";

interface TopToolbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  session: DeviceSession | null;
  onWorkspaceRename: (name: string) => Promise<void>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  saveState: "saved" | "saving" | "unsaved";
  isExporting: boolean;
  onExportPdf: () => void;
  onOpenProjects: () => void;
  onOpenUploadPdf: () => void;
}

export function TopToolbar({
  title,
  onTitleChange,
  session,
  onWorkspaceRename,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  saveState,
  isExporting,
  onExportPdf,
  onOpenProjects,
  onOpenUploadPdf,
}: TopToolbarProps) {
  const [workspaceInput, setWorkspaceInput] = useState(
    session?.workspaceName || ""
  );
  const [savingName, setSavingName] = useState(false);

  const handleWorkspaceSave = async () => {
    if (!workspaceInput.trim()) return;
    setSavingName(true);
    try {
      await onWorkspaceRename(workspaceInput.trim());
    } finally {
      setSavingName(false);
    }
  };

  return (
    <header
      className="h-14 shrink-0 px-3 flex items-center justify-between text-white shadow-sm select-none z-30"
      style={{
        background:
          "#222",
      }}
    >
      {/* Left section: Logo + File + Undo/Redo + Save status */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 pr-2">
          <div className="h-8 w-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 shadow-inner">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold tracking-tight text-base hidden sm:inline">
            PDF-Editor
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenProjects}
          className="text-white hover:bg-white/15 hover:text-white gap-1.5 h-8 px-2.5 text-xs font-medium"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden md:inline">My PDFs</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenUploadPdf}
          className="text-white hover:bg-white/15 hover:text-white gap-1.5 h-8 px-2.5 text-xs font-medium"
        >
          <FileUp className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Import PDF</span>
        </Button>

        <div className="h-5 w-px bg-white/25 mx-1 hidden sm:block" />

        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!canUndo}
                  onClick={onUndo}
                  className="h-8 w-8 text-white hover:bg-white/15 hover:text-white disabled:opacity-40"
                />
              }
            >
              <Undo2 className="h-4 w-4" />
            </TooltipTrigger>
            <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!canRedo}
                  onClick={onRedo}
                  className="h-8 w-8 text-white hover:bg-white/15 hover:text-white disabled:opacity-40"
                />
              }
            >
              <Redo2 className="h-4 w-4" />
            </TooltipTrigger>
            <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
          </Tooltip>
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/10 text-xs text-white/90 cursor-default" />
            }
          >
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Cloud className="h-3.5 w-3.5" />
                <span>{saveState === "saved" ? "Saved" : "Pending"}</span>
              </>
            )}
          </TooltipTrigger>
          <TooltipContent>
            Auto-saved to your device cookie workspace
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Center: Editable Document Title */}
      <div className="flex-1 max-w-xs mx-3">
        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Document title"
          className="h-8 bg-white/15 border-white/20 text-white placeholder:text-white/60 text-center font-medium text-sm focus-visible:ring-white/50 focus-visible:bg-white/20 truncate"
          placeholder="Untitled PDF Design"
        />
      </div>

      {/* Right: Device Cookie Session + Download PDF */}
      <div className="flex items-center gap-2">
        <Popover
          onOpenChange={(open) => {
            if (open && session) {
              setWorkspaceInput(session.workspaceName);
            }
          }}
        >
          <PopoverTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 bg-white/15 hover:bg-white/25 text-white hover:text-white gap-1.5 text-xs font-medium rounded-lg border border-white/20"
              />
            }
          >
            <Cookie className="h-3.5 w-3.5" />
            <span className="hidden sm:inline max-w-[130px] truncate">
              {session?.workspaceName || "Device Session"}
            </span>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-sm text-slate-900">
                    Device Cookie Account
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    No login required. Your PDFs and uploads stay linked to this
                    browser&apos;s secure HTTP-only cookie.
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className="text-[10px] shrink-0 uppercase"
                >
                  {session?.storageMode === "mongodb" ? "MongoDB" : "Local DB"}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Workspace Name
                </label>
                <div className="flex gap-1.5">
                  <Input
                    value={workspaceInput}
                    onChange={(e) => setWorkspaceInput(e.target.value)}
                    className="h-8 text-xs"
                    placeholder="My PDF Studio"
                  />
                  <Button
                    size="sm"
                    className="h-8 px-2.5"
                    onClick={handleWorkspaceSave}
                    disabled={savingName}
                  >
                    {savingName ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>

              {session?.deviceId && (
                <div className="rounded-md bg-slate-50 border border-slate-200 px-2.5 py-2 text-[11px] text-slate-600 font-mono break-all">
                  Device ID: {session.deviceId}
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>

        <Button
          onClick={onExportPdf}
          disabled={isExporting}
          size="sm"
          className="h-8 px-3.5 bg-white text-slate-900 hover:bg-slate-100 font-semibold text-xs gap-1.5 shadow-sm"
        >
          {isExporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>{isExporting ? "Exporting..." : "Download PDF"}</span>
        </Button>
      </div>
    </header>
  );
}
