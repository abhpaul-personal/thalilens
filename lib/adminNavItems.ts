export type Badges = {
  newSignups: number;
  dinnerChecksWaiting: number;
  depositsWaiting: number;
  requestsOpen: number;
};

export const GROUPS: { label: string; items: { label: string; href: string; badge?: keyof Badges }[] }[] = [
  {
    label: "Daily",
    items: [
      { label: "Board", href: "/admin/board" },
      { label: "Sign-ups", href: "/admin/signups", badge: "newSignups" },
      { label: "Tester reports", href: "/admin/reports" },
    ],
  },
  {
    label: "Checks",
    items: [
      { label: "Dinner checks", href: "/admin/dinner-checks", badge: "dinnerChecksWaiting" },
      { label: "Deposits", href: "/admin/deposits", badge: "depositsWaiting" },
      { label: "Spot checks", href: "/admin/spot-checks" },
    ],
  },
  {
    label: "Overview",
    items: [
      { label: "Results", href: "/admin/results" },
      { label: "Testers", href: "/admin" },
      { label: "Requests", href: "/admin/requests", badge: "requestsOpen" },
    ],
  },
];

export const MORE_ITEMS = [
  { label: "Dinner checks", href: "/admin/dinner-checks", badge: "dinnerChecksWaiting" as const },
  { label: "Deposits", href: "/admin/deposits", badge: "depositsWaiting" as const },
  { label: "Spot checks", href: "/admin/spot-checks" },
  { label: "Results", href: "/admin/results" },
  { label: "Testers", href: "/admin" },
  { label: "Requests", href: "/admin/requests", badge: "requestsOpen" as const },
];
