"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import type { TripMetadata } from "@/types/itinerary";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";
import { Field } from "@/components/ui/molecules/Field";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { Input } from "@/components/ui/atoms/Input";

export interface EditTripModalProps {
  metadata: TripMetadata;
  onSave: (patch: Partial<TripMetadata>) => void;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}

interface FormState {
  title: string;
  destination: string;
  startDate: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const HEADING_ID = "edit-trip-modal-heading";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toFormState(metadata: TripMetadata): FormState {
  return {
    title: metadata.title,
    destination: metadata.destination,
    startDate: metadata.startDate,
  };
}

export function EditTripModal({ metadata, onSave, onClose, onAnnounce }: EditTripModalProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(metadata));
  const [errors, setErrors] = useState<FormErrors>({});
  const fieldRefs = useRef<Partial<Record<keyof FormState, HTMLInputElement | null>>>({});

  const setField = <K extends keyof FormState>(key: K, value: string) => {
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
    const trimmedDestination = form.destination.trim();
    if (trimmedDestination.length === 0) {
      next.destination = "Destination is required.";
    } else if (trimmedDestination.length > 120) {
      next.destination = "Keep the destination under 120 characters.";
    }
    if (form.startDate.length === 0 || !DATE_PATTERN.test(form.startDate)) {
      next.startDate = "Pick a valid start date.";
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (["title", "destination", "startDate"] as const).find(
      (key) => nextErrors[key],
    );
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }
    onSave({
      title: form.title.trim(),
      destination: form.destination.trim(),
      startDate: form.startDate,
    });
    onAnnounce("Trip details updated");
    onClose();
  };

  return (
    <ModalFrame labelledBy={HEADING_ID} onClose={onClose} panelClassName="max-w-md">
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 pb-3 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2 id={HEADING_ID} className="text-balance text-base font-semibold text-slate-900">
              Edit Trip Details
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Update the name, destination, or start date.
            </p>
          </div>
          <IconButton size="sm" ariaLabel="Close trip details form" icon={X} onClick={onClose} />
        </div>

        <div className="space-y-4 px-5 py-4 sm:px-6">
          <Field id="trip-title" label="Trip Title" error={errors.title}>
            {({ describedBy }) => (
              <Input
                id="trip-title"
                name="trip-title"
                value={form.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="Where do you want to go?"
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

          <Field id="trip-destination" label="Destination" error={errors.destination}>
            {({ describedBy }) => (
              <Input
                id="trip-destination"
                name="trip-destination"
                value={form.destination}
                onChange={(event) => setField("destination", event.target.value)}
                placeholder="e.g., Tokyo, Japan or Amalfi Coast"
                maxLength={121}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(errors.destination)}
                aria-describedby={describedBy}
                ref={(element) => {
                  fieldRefs.current.destination = element;
                }}
              />
            )}
          </Field>

          <Field
            id="trip-start-date"
            label="Start Date"
            error={errors.startDate}
            hint="All day dates shift automatically when this changes."
          >
            {({ describedBy }) => (
              <Input
                id="trip-start-date"
                name="trip-start-date"
                type="date"
                value={form.startDate}
                onChange={(event) => setField("startDate", event.target.value)}
                aria-invalid={Boolean(errors.startDate)}
                aria-describedby={describedBy}
                ref={(element) => {
                  fieldRefs.current.startDate = element;
                }}
              />
            )}
          </Field>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200/80 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save Trip Details</Button>
        </div>
      </form>
    </ModalFrame>
  );
}
