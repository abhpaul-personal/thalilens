export const SLOTS = [
  { slug: "breakfast", label: "Breakfast" },
  { slug: "lunch", label: "Lunch" },
  { slug: "evening-snack", label: "Evening snack" },
  { slug: "dinner", label: "Dinner" },
  { slug: "drinks", label: "Drinks" },
] as const;

export type SlotSlug = (typeof SLOTS)[number]["slug"];

export function slotLabel(slug: string): string {
  return SLOTS.find((s) => s.slug === slug)?.label ?? slug;
}

export function isValidSlot(slug: string): slug is SlotSlug {
  return SLOTS.some((s) => s.slug === slug);
}
