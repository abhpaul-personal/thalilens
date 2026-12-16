// Part 10: trimmed to three flat items for the public demo — no groups,
// no badges (none of these three are an actionable queue the way the old
// sign-ups/dinner-checks/deposits/requests badges were). Those other admin
// pages still exist and work, just unlinked from navigation.
export const ADMIN_NAV_ITEMS: { label: string; href: string }[] = [
  { label: "Demo accounts", href: "/admin" },
  { label: "Spot checks", href: "/admin/spot-checks" },
  { label: "Results", href: "/admin/results" },
];
