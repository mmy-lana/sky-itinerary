"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ActivityCategory,
  ActivityDraft,
  CurrencyCode,
  CurrencyDefinition,
} from "@/types/itinerary";
import { CATEGORY_META, CURRENCIES } from "@/lib/constants";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";
import { ConfirmDialog } from "@/components/ui/molecules/ConfirmDialog";
import { Field } from "@/components/ui/molecules/Field";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { Input } from "@/components/ui/atoms/Input";
import { Select } from "@/components/ui/atoms/Select";
import { Textarea } from "@/components/ui/atoms/Textarea";

export interface ActivityModalProps {
  mode: "add" | "edit";
  dayNumber: number;
  customCurrencies: CurrencyDefinition[];
  initialDraft: ActivityDraft;
  onSave: (draft: ActivityDraft) => void;
  onClose: () => void;
}

interface FormState {
  title: string;
  category: ActivityCategory;
  startTime: string;
  endTime: string;
  location: string;
  notes: string;
  cost: string;
  currency: CurrencyCode;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const CATEGORY_OPTIONS = Object.values(CATEGORY_META);

function toFormState(draft: ActivityDraft): FormState {
  return {
    title: draft.title,
    category: draft.category,
    startTime: draft.startTime,
    endTime: draft.endTime,
    location: draft.location ?? "",
    notes: draft.notes ?? "",
    cost: draft.cost === undefined ? "" : String(draft.cost),
    currency: draft.currency,
  };
}

export function ActivityModal({
  mode,
  dayNumber,
  customCurrencies,
  initialDraft,
  onSave,
  onClose,
}: ActivityModalProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initialDraft));
  const [errors, setErrors] = useState<FormErrors>({});
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const fieldRefs = useRef<Partial<Record<keyof FormState, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null>>>({});

  const isDirty = useMemo(() => {
    const initial = toFormState(initialDraft);
    return (
      form.title !== initial.title ||
      form.category !== initial.category ||
      form.startTime !== initial.startTime ||
      form.endTime !== initial.endTime ||
      form.location !== initial.location ||
      form.notes !== initial.notes ||
      form.cost !== initial.cost ||
      form.currency !== initial.currency
    );
  }, [form, initialDraft]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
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

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const trimmedTitle = form.title.trim();
    if (trimmedTitle.length === 0) {
      next.title = "Title is required.";
    } else if (trimmedTitle.length > 120) {
      next.title = "Keep the title under 120 characters.";
    }
    if (form.startTime.length === 0) {
      next.startTime = "Pick a start time.";
    }
    if (form.endTime.length === 0) {
      next.endTime = "Pick an end time.";
    } else if (form.endTime === form.startTime) {
      // An end time earlier than the start time is valid: the activity wraps
      // past midnight (red-eye flights land "before" they take off).
      next.endTime = "End time must differ from the start time.";
    }
    if (form.location.trim().length > 200) {
      next.location = "Keep the location under 200 characters.";
    }
    if (form.notes.trim().length > 500) {
      next.notes = "Keep the notes under 500 characters.";
    }
    if (form.cost.trim().length > 0) {
      const costValue = Number(form.cost);
      if (!Number.isFinite(costValue) || costValue < 0) {
        next.cost = "Cost must be zero or more.";
      }
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (
      ["title", "startTime", "endTime", "category", "location", "notes", "cost", "currency"] as const
    ).find((key) => nextErrors[key]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }
    const trimmedLocation = form.location.trim();
    const trimmedNotes = form.notes.trim();
    const costValue = form.cost.trim().length > 0 ? Number(form.cost) : undefined;
    onSave({
      title: form.title.trim(),
      category: form.category,
      startTime: form.startTime,
      endTime: form.endTime,
      location: trimmedLocation.length > 0 ? trimmedLocation : undefined,
      notes: trimmedNotes.length > 0 ? trimmedNotes : undefined,
      cost: costValue,
      currency: form.currency,
    });
  };

  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  }, [isDirty, onClose]);

  const headingId = "activity-modal-heading";

  return (
    <>
      <ModalFrame labelledBy={headingId} onClose={handleRequestClose} panelClassName="max-w-lg">
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex items-start justify-between gap-3 border-b border-ink-200/80 px-5 pb-3 pt-5 sm:px-6">
            <div className="min-w-0">
              <h2 id={headingId} className="text-balance text-base font-semibold text-ink-900">
                {mode === "add" ? `Add Activity — Day ${dayNumber}` : "Edit Activity"}
              </h2>
              <p className="mt-0.5 text-xs text-ink-400">
                {mode === "add" ? "Build the next block of your day." : "Update the trip details."}
              </p>
            </div>
            <IconButton size="sm" ariaLabel="Close activity form" icon={X} onClick={handleRequestClose} />
          </div>

          <div className="space-y-4 px-5 py-4 sm:px-6">
            <Field
              id="activity-title"
              label="Title"
              error={errors.title}
              hint="Example: Sunset dinner in Ginza…"
            >
              {({ describedBy }) => (
                <Input
                  id="activity-title"
                  name="activity-title"
                  value={form.title}
                  onChange={(event) => setField("title", event.target.value)}
                  placeholder="Sunset dinner in Ginza…"
                  maxLength={121}
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={describedBy}
                  ref={(element) => {
                    fieldRefs.current.title = element;
                  }}
                />
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="activity-category" label="Category">
                {({ describedBy }) => (
                  <Select
                    id="activity-category"
                    name="activity-category"
                    value={form.category}
                    onChange={(event) => setField("category", event.target.value as ActivityCategory)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.category = element;
                    }}
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.label} value={option.label}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              <Field id="activity-currency" label="Currency">
                {({ describedBy }) => {
                  const standardCodes = new Set(CURRENCIES.map((option) => option.code));
                  const customCodes = new Set(
                    customCurrencies.map((option) => option.code),
                  );
                  const isOrphan =
                    !standardCodes.has(form.currency) && !customCodes.has(form.currency);
                  return (
                    <Select
                      id="activity-currency"
                      name="activity-currency"
                      value={form.currency}
                      onChange={(event) => setField("currency", event.target.value as CurrencyCode)}
                      aria-describedby={describedBy}
                      ref={(element) => {
                        fieldRefs.current.currency = element;
                      }}
                    >
                      <optgroup label="Standard Currencies">
                        {CURRENCIES.map((option) => (
                          <option key={option.code} value={option.code}>
                            {option.code} — {option.label}
                          </option>
                        ))}
                      </optgroup>
                      {customCurrencies.length > 0 ? (
                        <optgroup label="Custom Currencies">
                          {customCurrencies.map((option) => (
                            <option key={option.code} value={option.code}>
                              {option.code} — {option.label}
                            </option>
                          ))}
                        </optgroup>
                      ) : null}
                      {isOrphan ? (
                        <optgroup label="Removed Currencies">
                          <option value={form.currency}>
                            {form.currency} — no longer in your currency list
                          </option>
                        </optgroup>
                      ) : null}
                    </Select>
                  );
                }}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="activity-start" label="Start Time" error={errors.startTime}>
                {({ describedBy }) => (
                  <Input
                    id="activity-start"
                    name="activity-start"
                    type="time"
                    value={form.startTime}
                    onChange={(event) => setField("startTime", event.target.value)}
                    aria-invalid={Boolean(errors.startTime)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.startTime = element;
                    }}
                  />
                )}
              </Field>

              <Field id="activity-end" label="End Time" error={errors.endTime}>
                {({ describedBy }) => (
                  <Input
                    id="activity-end"
                    name="activity-end"
                    type="time"
                    value={form.endTime}
                    onChange={(event) => setField("endTime", event.target.value)}
                    aria-invalid={Boolean(errors.endTime)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.endTime = element;
                    }}
                  />
                )}
              </Field>
            </div>

            <Field
              id="activity-location"
              label="Location"
              error={errors.location}
              hint="Neighborhood, venue, or transfer point."
            >
              {({ describedBy }) => (
                <Input
                  id="activity-location"
                  name="activity-location"
                  value={form.location}
                  onChange={(event) => setField("location", event.target.value)}
                  placeholder="Otemachi, Chiyoda City…"
                  maxLength={201}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.location)}
                  aria-describedby={describedBy}
                  ref={(element) => {
                    fieldRefs.current.location = element;
                  }}
                />
              )}
            </Field>

            <Field
              id="activity-notes"
              label="Notes"
              error={errors.notes}
              hint="Confirmation numbers, dress codes, meeting points."
            >
              {({ describedBy }) => (
                <Textarea
                  id="activity-notes"
                  name="activity-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(event) => setField("notes", event.target.value)}
                  placeholder="Reservation under the concierge desk…"
                  maxLength={501}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={describedBy}
                  ref={(element) => {
                    fieldRefs.current.notes = element;
                  }}
                />
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="activity-cost"
                label="Cost"
                error={errors.cost}
                hint="Leave empty when the item is free."
              >
                {({ describedBy }) => (
                  <Input
                    id="activity-cost"
                    name="activity-cost"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={0.01}
                    value={form.cost}
                    onChange={(event) => setField("cost", event.target.value)}
                    placeholder="48000…"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.cost)}
                    aria-describedby={describedBy}
                    ref={(element) => {
                      fieldRefs.current.cost = element;
                    }}
                  />
                )}
              </Field>
            </div>
          </div>

          <div
            className={cn(
              // The panel scrolls its own content, so the primary action has to
              // stay pinned to the bottom edge instead of scrolling away.
              "sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-ink-200/80 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6",
              "pb-[max(1rem,env(safe-area-inset-bottom))]",
            )}
          >
            <Button variant="ghost" onClick={handleRequestClose}>
              Cancel
            </Button>
            <Button type="submit">{mode === "add" ? "Add Activity" : "Save Changes"}</Button>
          </div>
        </form>
      </ModalFrame>

      {showDiscardConfirm ? (
        <ConfirmDialog
          title="Discard changes?"
          message="Your edits to this activity have not been saved yet."
          confirmLabel="Discard Changes"
          confirmLoadingLabel="Discarding…"
          cancelLabel="Keep Editing"
          onConfirm={() => {
            setShowDiscardConfirm(false);
            onClose();
          }}
          onCancel={() => setShowDiscardConfirm(false)}
        />
      ) : null}
    </>
  );
}