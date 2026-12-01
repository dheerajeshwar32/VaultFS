import React, { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface AppleDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  maxWidthClass?: string;
  lightDismiss?: boolean;
  children: React.ReactNode;
}

/**
 * Accessible native HTML <dialog> modal styled after macOS Sonoma/Sequoia sheets.
 * Uses showModal() for built-in inert background, focus containment, and Esc dismissal.
 */
export const AppleDialog: React.FC<AppleDialogProps> = ({
  open,
  onClose,
  titleId,
  maxWidthClass = "max-w-xl",
  lightDismiss = true,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      onClose();
    };

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!lightDismiss) return;
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!lightDismiss) return;
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("close", handleNativeClose);
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose, lightDismiss]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`apple-dialog w-full ${maxWidthClass}`}
      {...(lightDismiss ? ({ closedby: "any" } as any) : {})}
    >
      <div className="bg-white/95 backdrop-blur-2xl border border-black/[0.08] rounded-[20px] shadow-apple-elevated text-[#1D1D1F] p-6 relative flex flex-col max-h-[88dvh] overflow-hidden">
        {children}
      </div>
    </dialog>
  );
};

interface AppleDialogHeaderProps {
  titleId: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClose: () => void;
}

export const AppleDialogHeader: React.FC<AppleDialogHeaderProps> = ({
  titleId,
  title,
  subtitle,
  icon,
  onClose,
}) => (
  <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-black/[0.06]">
    <div className="flex items-center gap-3 min-w-0">
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="min-w-0">
        <h1 id={titleId} className="text-[16px] font-semibold tracking-tight text-[#1D1D1F] truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[12px] text-[#6E6E73] mt-0.5 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
    <button
      type="button"
      onClick={onClose}
      aria-label="Close dialog"
      className="w-7 h-7 rounded-full bg-black/[0.05] hover:bg-black/[0.1] text-[#515154] hover:text-[#1D1D1F] flex items-center justify-center transition-colors shrink-0"
    >
      <X className="w-3.5 h-3.5" />
    </button>
  </div>
);

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AppleConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  const titleId = "apple-confirm-title";
  return (
    <AppleDialog open={open} onClose={onCancel} titleId={titleId} maxWidthClass="max-w-sm">
      <div className="flex flex-col items-center text-center pt-1">
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-3.5 border ${
            destructive
              ? "bg-rose-50 text-rose-600 border-rose-200"
              : "bg-blue-50 text-[#0071E3] border-blue-200"
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h1 id={titleId} className="text-[15px] font-semibold text-[#1D1D1F] tracking-tight">
          {title}
        </h1>
        <p className="text-[13px] text-[#515154] mt-1.5 leading-relaxed">{description}</p>
        <div className="grid grid-cols-2 gap-2.5 w-full mt-5">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1D1D1F] text-[13px] font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-white text-[13px] font-semibold shadow-sm transition-colors ${
              destructive
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#0071E3] hover:bg-[#0077ED]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </AppleDialog>
  );
};
