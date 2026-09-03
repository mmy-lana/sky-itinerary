"use client";

import { useEffect, useState } from "react";
import { HASH_PREFIX } from "@/lib/constants";
import { decompressItinerary } from "@/lib/sync";
import { useItineraryStore } from "@/features/itinerary/store/useItineraryStore";

const FAILURE_NOTICE = "The shared link could not be read — showing your saved trip.";
const SUCCESS_NOTICE = "Shared trip loaded from the link.";

export function useHashItinerary(): string | null {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const scheduleClear = () => {
      window.setTimeout(() => {
        if (!cancelled) {
          setNotice(null);
        }
      }, 5000);
    };

    const run = async () => {
      try {
        await useItineraryStore.persist.rehydrate();
        if (cancelled) {
          return;
        }

        const rawHash = window.location.hash;
        const prefix = `#${HASH_PREFIX}=`;
        if (!rawHash.startsWith(prefix)) {
          return;
        }

        const payload = rawHash.slice(prefix.length);
        const result = decompressItinerary(payload);
        const { loadItinerary } = useItineraryStore.getState();

        if (result.ok) {
          loadItinerary(result.data);
          if (!cancelled) {
            setNotice(SUCCESS_NOTICE);
            scheduleClear();
          }
        } else if (!cancelled) {
          setNotice(FAILURE_NOTICE);
          scheduleClear();
        }

        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      } catch {
        if (!cancelled) {
          setNotice(FAILURE_NOTICE);
          scheduleClear();
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, []);

  return notice;
}