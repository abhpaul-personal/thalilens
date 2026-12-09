"use client";

import { useEffect, useState } from "react";
import { Smartphone, Plus, Share } from "lucide-react";

type Platform = "ios" | "android" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "other";
}

// Always-visible version of HomeScreenTipCard's instructions, for the Me
// screen — unlike the one-time Today tip, this never dismisses itself.
export function HomeScreenHelpCard() {
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(detectPlatform());
  }, []);

  return (
    <div className="flex items-start gap-3">
      <div className="relative shrink-0 w-10 h-10 rounded-full bg-amber/30 flex items-center justify-center">
        <Smartphone className="w-5 h-5 text-ink" />
        <Plus className="w-3.5 h-3.5 text-ink absolute -right-0.5 -bottom-0.5 bg-card rounded-full" strokeWidth={3} />
      </div>
      <div className="flex flex-col gap-1 flex-1">
        {(platform === "ios" || platform === "other") && (
          <p className="text-[15px] text-ink-2">
            iPhone: tap the Share button (<Share className="w-[15px] h-[15px] inline -translate-y-[1px]" />
            ), then Add to Home Screen.
          </p>
        )}
        {(platform === "android" || platform === "other") && (
          <p className="text-[15px] text-ink-2">Android: tap the menu (⋮), then Add to Home screen.</p>
        )}
      </div>
    </div>
  );
}
