"use client";

import { useState } from "react";
import { RotateCcw, Printer, Eye } from "@/components/icons";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface FormActionsBarProps {
  isDirty: boolean;
  isSubmitting: boolean;
  onSaveAndPrint: () => void;
  onPreview: () => void;
  onReset: () => void;
}

export function FormActionsBar({
  isDirty,
  isSubmitting,
  onSaveAndPrint,
  onPreview,
  onReset,
}: FormActionsBarProps) {
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const requestReset = () => {
    if (isDirty) {
      setResetDialogOpen(true);
    } else {
      onReset();
    }
  };

  return (
    <>
      <div className="sticky bottom-0 z-10 -mx-6 mt-3 border-t border-neutral-200 bg-white/95 px-6 py-2 backdrop-blur supports-[backdrop-filter]:bg-white/80 print:hidden">
        <div className="mx-auto flex max-w-[1280px] justify-end">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" size="sm" className="transition active:scale-95" onClick={requestReset} type="button">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </Button>
            <Button variant="ghost" size="sm" className="transition active:scale-95" onClick={onPreview} type="button">
              <Eye className="h-4 w-4" aria-hidden="true" />
              Preview
            </Button>
            <Button variant="secondary" className="bg-[#ED7224] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-95" size="sm" isLoading={isSubmitting} onClick={onSaveAndPrint} type="button">
              <Printer className="h-4 w-4" aria-hidden="true" />
              Save & Print
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Discard all changes?"
        description="This will clear every field you've entered on this consignment note. This can't be undone."
        confirmLabel="Discard changes"
        destructive
        onConfirm={() => {
          setResetDialogOpen(false);
          onReset();
        }}
        onCancel={() => setResetDialogOpen(false)}
      />
    </>
  );
}