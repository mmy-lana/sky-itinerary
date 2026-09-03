"use client";

import { Component, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Link2, Monitor, QrCode, Share2, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";

const QR_URL_LIMIT = 2200;

interface QrErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface QrErrorBoundaryState {
  hasError: boolean;
}

class QrErrorBoundary extends Component<QrErrorBoundaryProps, QrErrorBoundaryState> {
  state: QrErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): QrErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[SyncModal] QR code rendering failed", error, errorInfo);
  }

  render(): ReactNode {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export interface SyncModalProps {
  shareUrl: string;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}

export function SyncModal({ shareUrl, onClose, onAnnounce }: SyncModalProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const canShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const showQr = shareUrl.length <= QR_URL_LIMIT;

  const qrFallback = (
    <div className="flex min-h-[184px] w-full flex-col items-center justify-center gap-2 text-center">
      <QrCode aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400" />
      <p className="text-pretty text-xs text-slate-500">
        QR code unavailable for large itineraries — use Copy Sync Link below.
      </p>
    </div>
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setCopyFailed(false);
      onAnnounce("Copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyFailed(true);
      onAnnounce("Copy failed — select the link text and copy manually");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: "Sky Itinerary — trip plan", url: shareUrl });
    } catch {
      // The user canceled the native share sheet or sharing is unavailable.
    }
  };

  return (
    <ModalFrame labelledBy="sync-modal-heading" onClose={onClose} panelClassName="max-w-md">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="sync-modal-heading" className="text-balance text-base font-semibold text-slate-900">
              Sync &amp; Share
            </h2>
            <p className="mt-1 text-pretty text-sm text-slate-600">
              Move this trip to another device in two steps.
            </p>
          </div>
          <IconButton size="sm" ariaLabel="Close sync dialog" icon={X} onClick={onClose} />
        </div>

        <figure className="mt-5 flex flex-col items-center">
          <div className="w-full max-w-[180px] rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:max-w-[208px]">
            {showQr ? (
              <QrErrorBoundary key={shareUrl} fallback={qrFallback}>
                <QRCodeSVG
                  value={shareUrl}
                  size={208}
                  level="L"
                  marginSize={2}
                  className="h-auto w-full"
                />
              </QrErrorBoundary>
            ) : (
              qrFallback
            )}
          </div>
          <figcaption className="sr-only">
            {showQr
              ? "QR code that opens the current trip plan"
              : "QR code unavailable — use the copy sync link option"}
          </figcaption>
        </figure>

        <div className="mt-5 space-y-2">
          <label htmlFor="sync-url" className="sr-only">
            Sync link
          </label>
          <input
            id="sync-url"
            readOnly
            value={shareUrl}
            onFocus={(event) => event.currentTarget.select()}
            spellCheck={false}
            autoComplete="off"
            className="h-11 w-full min-w-0 truncate rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="flex-1"
              leadingIcon={copied ? Check : Copy}
              onClick={handleCopy}
            >
              {copied ? "Copied" : "Copy Sync Link"}
            </Button>
            {canShare ? (
              <Button
                variant="secondary"
                className="flex-1"
                leadingIcon={Share2}
                onClick={handleShare}
              >
                Share…
              </Button>
            ) : null}
          </div>
          {copyFailed ? (
            <p role="alert" className="text-xs text-red-600">
              Copy failed — select the link text and copy manually
            </p>
          ) : null}
        </div>

        <ol className="mt-6 space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
              <Smartphone aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900">On your phone</p>
              <p className="text-pretty text-xs text-slate-500">
                Scan the QR code, or open the copied link in the mobile browser.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
              <Monitor aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900">On this device</p>
              <p className="text-pretty text-xs text-slate-500">
                The trip loads instantly and the address bar clears itself.
              </p>
            </div>
          </li>
        </ol>

        <p
          className={cn(
            "mt-6 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500",
          )}
        >
          <Link2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          The link contains your whole plan — no account, no server.
        </p>
      </div>
    </ModalFrame>
  );
}