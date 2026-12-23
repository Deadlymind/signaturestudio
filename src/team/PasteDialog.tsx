"use client";

import { useState } from "react";
import { t } from "@/i18n";
import { Dialog } from "@/parts/Dialog";
import { AreaField } from "@/parts/Fields";

/** For rows from a spreadsheet, on a phone too, where nobody can press Ctrl+V. */
export function PasteDialog({ onUse, onClose }: { onUse: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  return (
    <Dialog
      title="Paste rows from a spreadsheet"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-main" disabled={!text.trim()} title={text.trim() ? undefined : t("Paste something first")} onClick={() => onUse(text)}>
          Use these rows
        </button>
      }
    >
      <p>Mark the rows in Excel, Numbers or Google Sheets, with the names of the columns above them, copy them and paste them here.</p>
      <AreaField label="Rows" rows={9} value={text} onChange={setText} />
    </Dialog>
  );
}
