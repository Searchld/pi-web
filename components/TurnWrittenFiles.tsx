"use client";

import { useI18n } from "@/hooks/useI18n";
import { getFileName } from "@/lib/file-paths";
import type { WrittenFile } from "@/lib/turn-written-files";
import type { FileLinkTarget } from "@/lib/file-links";
import { getFileIcon } from "./FileIcons";

/**
 * Lists the files a turn actually wrote, as buttons that open each one in the
 * preview pane. Entries come from the turn's successful `write`/`edit` tool
 * calls — the reply text is never scanned for paths.
 */
export function TurnWrittenFiles({ files, onOpenFile, allowDownload }: {
  files: WrittenFile[];
  onOpenFile?: (filePath: string, target?: FileLinkTarget & { download?: boolean }) => void;
  allowDownload?: boolean;
}) {
  const { t } = useI18n();
  if (files.length === 0) return null;

  return (
    <div aria-label={t("chat.filesWritten")} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 6 }}>
      {files.map(({ filePath }) => {
        const name = getFileName(filePath);
        return (
          <span key={filePath} style={{ display: "inline-flex", gap: 4 }}>
          <button
            type="button"
            title={filePath}
            aria-label={t("chat.openWrittenFile", { name })}
            onClick={() => onOpenFile?.(filePath)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              fontSize: 12,
              fontFamily: "var(--font-mono)",
              color: "var(--text)",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            {getFileIcon(name, 12)}
            <span>{name}</span>
          </button>
          {allowDownload && onOpenFile && (
            <button type="button" onClick={() => onOpenFile(filePath, { download: true })}
              aria-label={`下载 ${name}`}
              style={{ padding: "2px 8px", fontSize: 12, color: "var(--text)", background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 6, cursor: "pointer" }}>
              下载
            </button>
          )}
          </span>
        );
      })}
    </div>
  );
}
