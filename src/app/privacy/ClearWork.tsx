"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { toast } from "@/kit";
import { Dialog } from "@/parts/Dialog";
import { clearAll, useSaved, whatIsKept } from "@/store/work";
import { useLocale } from "@/use-locale";

/** Deletes everything this app has stored, after asking. */
export function ClearWork() {
  useLocale();
  const saved = useSaved().length;
  const [kept, setKept] = useState<{ work: boolean; team: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const after = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    let here = true;
    whatIsKept().then(
      (found) => here && setKept(found),
      () => here && setKept({ work: false, team: false }),
    );
    return () => {
      here = false;
    };
  }, []);

  const nothing = kept !== null && !kept.work && !kept.team && !saved;
  const clear = async () => {
    setAsking(false);
    try {
      await clearAll();
      setKept({ work: false, team: false });
      toast.success(t("Cleared the saved work"));
      // The button that opened this has nothing left to do and cannot take the keyboard back.
      window.setTimeout(() => after.current?.focus());
    } catch {
      toast.error(t("The browser refused to delete it"), { description: t("Clear the data of this site in the settings of your browser.") });
    }
  };
  return (
    <>
      {nothing && <p>Nothing of yours is saved in this browser.</p>}
      {kept?.work && <p>There is a signature you were working on.</p>}
      {saved > 0 && <p translate="no">{plural(saved, "There is {count} saved signature.", "There are {count} saved signatures.")}</p>}
      {kept?.team && <p>There is a list of a team.</p>}
      {!nothing && <p>Deleting cannot be undone, so download a settings file first if you may need a signature again.</p>}
      <div className="article-actions" style={{ marginTop: 12 }}>
        <button type="button" className="btn btn-small" disabled={nothing || kept === null} onClick={() => setAsking(true)}>
          <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />
          Clear saved work
        </button>
        <Link href="/editor/" className="btn btn-small" ref={after}>
          Open the editor
        </Link>
      </div>
      {asking && (
        <Dialog
          title="Clear saved work"
          onClose={() => setAsking(false)}
          footer={
            <>
              <button type="button" className="btn btn-main" onClick={() => void clear()}>
                Delete everything
              </button>
              <button type="button" className="btn" onClick={() => setAsking(false)}>
                Keep it
              </button>
            </>
          }
        >
          <p>The signature you are working on, all saved signatures and the list of your team will be deleted from this browser, in the classic design too.</p>
        </Dialog>
      )}
    </>
  );
}
