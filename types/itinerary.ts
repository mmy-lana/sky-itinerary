export type ActivityCategory =
  | "Flight"
  | "Lodging"
  | "Food"
  | "Sightseeing"
  | "Transport"
  | "Meeting";

export type CurrencyCode = string;

export interface CurrencyDefinition {
  code: string;
  label: string;
  symbol?: string;
  isCustom?: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: ActivityCategory;
  startTime: string;
  endTime: string;
  location?: string;
  notes?: string;
  cost?: number;
  currency: CurrencyCode;
}

export interface DayPlan {
  id: string;
  dayNumber: number;
  date: string;
  activities: ActivityItem[];
}

export interface TripMetadata {
  title: string;
  destination: string;
  startDate: string;
}

export interface ItineraryData {
  metadata: TripMetadata;
  days: DayPlan[];
}

export type ActivityDraft = Omit<ActivityItem, "id">;

export interface ItineraryState extends ItineraryData {
  customCurrencies: CurrencyDefinition[];
}

export interface ItineraryActions {
  reorderDays(activeId: string, overId: string): void;
  reorderActivities(dayId: string, activeId: string, overId: string): void;
  moveActivityToDay(activityId: string, targetDayId: string, targetIndex?: number): void;
  addDay(): void;
  removeDay(dayId: string): void;
  addActivity(dayId: string, draft: ActivityDraft): void;
  updateActivity(activityId: string, patch: Partial<ActivityDraft>): void;
  deleteActivity(activityId: string): void;
  loadItinerary(data: ItinerarySnapshot): void;
  updateMetadata(patch: Partial<TripMetadata>): void;
  addCustomCurrency(currency: CurrencyDefinition): void;
  removeCustomCurrency(code: string): void;
  resetToDefault(): void;
}

export type ItineraryStore = ItineraryState & ItineraryActions;

export interface ItinerarySnapshot extends ItineraryData {
  customCurrencies?: CurrencyDefinition[];
}