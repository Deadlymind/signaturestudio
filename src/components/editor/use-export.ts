"use client";

import { createElement, useCallback } from "react";
import { toast } from "sonner";
import { CopyWarning } from "./notices";
import { copyRichHtml, copyText, downloadSignatureHtml, exportConfig } from "@/lib/signature/export";
import { useEditor } from "./store";

export function useExportActions() {
  const { html, plainText, config, activeName, issues } = useEditor();

  const copySignature = useCallback(async () => {
    try {
      await copyRichHtml(html, plainText);
      const errors = issues.filter((i) => i.level === "error").length;
      toast.success("Signature copied", {
        description: errors
          ? createElement(CopyWarning, { errors })
          : "Paste it into your email client's signature settings.",
      });
    } catch {
      toast.error("Your browser blocked the copy", {
        description: "Use Download HTML, open the file, select all and copy it instead.",
      });
    }
  }, [html, plainText, issues]);

  const copySource = useCallback(async () => {
    try {
      await copyText(html);
      toast.success("HTML source copied", { description: "Paste it where your client accepts raw HTML (e.g. Thunderbird)." });
    } catch {
      toast.error("Your browser blocked the copy", { description: "Select the code in the HTML tab and copy it manually." });
    }
  }, [html]);

  const download = useCallback(() => {
    downloadSignatureHtml(html, activeName);
    toast.success("HTML file downloaded");
  }, [html, activeName]);

  const exportJson = useCallback(() => {
    exportConfig(config, activeName);
    toast.success("Configuration exported", { description: "Import it later to keep editing on any device." });
  }, [config, activeName]);

  return { copySignature, copySource, download, exportJson };
}
