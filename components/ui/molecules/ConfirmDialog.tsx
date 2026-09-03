"use client";

import { useId } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/atoms/Button";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  confirmLoadingLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  confirmLoadingLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isLoading = false,
}: ConfirmDialogProps) {
  const headingId = useId();

  return (
    <ModalFrame labelledBy={headingId} onClose={onCancel} panelClassName="max-w-md">
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id={headingId} className="text-balance text-base font-semibold text-slate-900">
              {title}
            </h2>
            <p className="mt-1 text-pretty text-sm text-slate-600">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            isLoading={isLoading}
            loadingLabel={confirmLoadingLabel}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalFrame>
  );
}