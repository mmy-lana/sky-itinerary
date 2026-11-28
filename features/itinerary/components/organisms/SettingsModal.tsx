"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { RotateCcw, Trash2, X } from "lucide-react";
import { CURRENCY_CODES } from "@/lib/constants";
import type { CurrencyDefinition } from "@/types/itinerary";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";
import { ConfirmDialog } from "@/components/ui/molecules/ConfirmDialog";
import { Field } from "@/components/ui/molecules/Field";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { Input } from "@/components/ui/atoms/Input";

export interface SettingsModalProps {
  customCurrencies: CurrencyDefinition[];
  onAddCurrency: (currency: CurrencyDefinition) => void;
  onRemoveCurrency: (code: string) => void;
  onResetToDefault: () => void;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}

interface CurrencyFormState {
  code: string;
  label: string;
  symbol: string;
}

type CurrencyFormErrors = Partial<Record<keyof CurrencyFormState, string>>;

const HEADING_ID = "settings-modal-heading";
const CODE_PATTERN = /^[A-Za-z0-9]{2,6}$/;
const EMPTY_FORM: CurrencyFormState = { code: "", label: "", symbol: "" };

export function SettingsModal({
  customCurrencies,
  onAddCurrency,
  onRemoveCurrency,
  onResetToDefault,
  onClose,
  onAnnounce,
}: SettingsModalProps) {
  const [form, setForm] = useState<CurrencyFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<CurrencyFormErrors>({});
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fieldRefs = useRef<
    Partial<Record<keyof CurrencyFormState, HTMLInputElement | null>>
  >({});

  const setField = <K extends keyof CurrencyFormState>(key: K, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const validate = (): CurrencyFormErrors => {
    const next: CurrencyFormErrors = {};
    const trimmedCode = form.code.trim();
    const trimmedLabel = form.label.trim();
    const trimmedSymbol = form.symbol.trim();

    if (trimmedCode.length === 0) {
      next.code = "Code is required.";
    } else if (!CODE_PATTERN.test(trimmedCode)) {
      next.code = "Code must be 2-6 letters or numbers.";
    } else {
      const normalizedCode = trimmedCode.toUpperCase();
      const matchesStandard = CURRENCY_CODES.some((code) => code === normalizedCode);
      const matchesCustom = customCurrencies.some(
        (currency) => currency.code.toUpperCase() === normalizedCode,
      );
      if (matchesStandard || matchesCustom) {
        next.code = "That code is already in use.";
      }
    }

    if (trimmedLabel.length === 0) {
      next.label = "Label is required.";
    } else if (trimmedLabel.length > 80) {
      next.label = "Keep the label under 80 characters.";
    }

    if (trimmedSymbol.length > 16) {
      next.symbol = "Keep the symbol under 16 characters.";
    }

    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (["code", "label", "symbol"] as const).find(
      (key) => nextErrors[key],
    );
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }
    const trimmedSymbol = form.symbol.trim();
    const normalizedCode = form.code.trim().toUpperCase();
    onAddCurrency({
      code: normalizedCode,
      label: form.label.trim(),
      symbol: trimmedSymbol.length > 0 ? trimmedSymbol : undefined,
      isCustom: true,
    });
    onAnnounce(`Currency ${normalizedCode} added.`);
    setForm(EMPTY_FORM);
  };

  return (
    <>
      <ModalFrame labelledBy={HEADING_ID} onClose={onClose} panelClassName="max-w-md">
        <div className="flex items-start justify-between gap-3 border-b border-ink-200/80 px-5 pb-3 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id={HEADING_ID}
              className="text-balance text-base font-semibold text-ink-900"
            >
              Settings
            </h2>
            <p className="mt-0.5 text-xs text-ink-400">
              Manage currencies and trip data.
            </p>
          </div>
          <IconButton size="sm" ariaLabel="Close settings" icon={X} onClick={onClose} />
        </div>

        <div className="space-y-6 px-5 py-4 sm:px-6">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-ink-900">Custom Currencies</h3>
            {customCurrencies.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-3 py-4 text-center text-sm text-ink-500">
                No custom currencies yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {customCurrencies.map((currency) => (
                  <li
                    key={currency.code}
                    className="flex items-center gap-2 rounded-xl border border-ink-200/80 bg-white px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-900">
                        {currency.code}
                      </p>
                      <p className="truncate text-xs text-ink-500">
                        {currency.label}
                        {currency.symbol ? (
                          <span> · Symbol: {currency.symbol}</span>
                        ) : null}
                      </p>
                    </div>
                    <IconButton
                      size="sm"
                      variant="destructive"
                      ariaLabel={`Remove ${currency.label} (${currency.code}) currency`}
                      icon={Trash2}
                      onClick={() => onRemoveCurrency(currency.code)}
                    />
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-3 rounded-xl border border-ink-200/80 bg-ink-50/50 p-3"
            >
              <p className="text-xs font-medium text-ink-600">Add Custom Currency</p>
              <Field
                id="settings-currency-code"
                label="Code"
                error={errors.code}
                hint="2-6 letters or numbers, for example KRW."
              >
                {({ describedBy }) => (
                  <Input
                    id="settings-currency-code"
                    name="settings-currency-code"
                    value={form.code}
                    onChange={(event) => setField("code", event.target.value)}
                    placeholder="KRW"
                    maxLength={6}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.code)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.code = element;
                    }}
                  />
                )}
              </Field>
              <Field id="settings-currency-label" label="Label" error={errors.label}>
                {({ describedBy }) => (
                  <Input
                    id="settings-currency-label"
                    name="settings-currency-label"
                    value={form.label}
                    onChange={(event) => setField("label", event.target.value)}
                    placeholder="South Korean Won"
                    maxLength={80}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.label)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.label = element;
                    }}
                  />
                )}
              </Field>
              <Field
                id="settings-currency-symbol"
                label="Symbol"
                error={errors.symbol}
                hint="Optional, for example ₩."
              >
                {({ describedBy }) => (
                  <Input
                    id="settings-currency-symbol"
                    name="settings-currency-symbol"
                    value={form.symbol}
                    onChange={(event) => setField("symbol", event.target.value)}
                    placeholder="₩"
                    maxLength={16}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.symbol)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.symbol = element;
                    }}
                  />
                )}
              </Field>
              <Button type="submit" className="w-full">
                Add Currency
              </Button>
            </form>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-ink-900">
              Restore the sample trip
            </h3>
            <p className="text-xs text-ink-500">
              Restores the sample “Tokyo in Three Days” trip and clears custom currencies. Everything in the sample is invented: fictional hotels and restaurants, illustrative prices.
            </p>
            <Button
              variant="destructive"
              leadingIcon={RotateCcw}
              onClick={() => setShowResetConfirm(true)}
              className="w-full"
            >
              Restore sample trip
            </Button>
          </section>
        </div>
      </ModalFrame>

      {showResetConfirm ? (
        <ConfirmDialog
          title="Reset trip?"
          message="This replaces your current trip with the sample itinerary. This cannot be undone."
          confirmLabel="Reset Trip"
          confirmLoadingLabel="Resetting…"
          cancelLabel="Cancel"
          onConfirm={() => {
            setShowResetConfirm(false);
            onResetToDefault();
          }}
          onCancel={() => setShowResetConfirm(false)}
        />
      ) : null}
    </>
  );
}