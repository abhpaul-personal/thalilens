"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Smartphone, Plus, Share } from "lucide-react";

type Platform = "ios" | "android" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "other";
}

// Covers both the standard media-query check and the iOS-only
// navigator.standalone flag (iOS doesn't support display-mode matching).
function isAlreadyStandalone(): boolean {
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return window.matchMedia("(display-mode: standalone)").matches || iosStandalone === true;
}

type State = { ready: boolean; hidden: boolean; platform: Platform };

export function HomeScreenTipCard() {
  const [{ ready, hidden, platform }, setState] = useState<State>({
    ready: false,
    hidden: false,
    platform: "other",
  });

  useEffect(() => {
    // One-time read of browser-only APIs (navigator, matchMedia) that
    // don't exist during SSR — there's no external system to subscribe to.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(
      isAlreadyStandalone()
        ? { ready: true, hidden: true, platform: "other" }
        : { ready: true, hidden: false, platform: detectPlatform() }
    );
  }, []);

  function dismiss() {
    setState((s) => ({ ...s, hidden: true }));
  }

  if (!ready || hidden) return null;

  return (
    <Card className="bg-amber-tint border-none">
      <div className="flex items-start gap-3">
        <div className="relative shrink-0 w-10 h-10 rounded-full bg-amber/30 flex items-center justify-center">
          <Smartphone className="w-5 h-5 text-ink" />
          <Plus className="w-3.5 h-3.5 text-ink absolute -right-0.5 -bottom-0.5 bg-amber-tint rounded-full" strokeWidth={3} />
        </div>
        <div className="flex flex-col gap-2 flex-1">
          <p className="text-[16px] font-bold text-ink">Add ThaliLens to your home screen</p>
          {(platform === "ios" || platform === "other") && (
            <p className="text-[15px] text-ink">
              Tap the Share button (<Share className="w-[15px] h-[15px] inline -translate-y-[1px]" />
              ), then Add to Home Screen. ThaliLens will open like an app.
            </p>
          )}
          {(platform === "android" || platform === "other") && (
            <p className="text-[15px] text-ink">
              Tap the menu (⋮), then Add to Home screen. ThaliLens will open like an app.
            </p>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="self-start rounded-full bg-green text-white text-[15px] font-bold px-5 py-2"
          >
            Got it
          </button>
        </div>
      </div>
    </Card>
  );
}
