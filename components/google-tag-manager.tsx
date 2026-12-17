"use client";

import { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  captureAndPersistAttribution,
  trackWhatsAppClicked,
  trackPhoneClicked,
} from "@/lib/tracking";

function AttributionAndClickListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Preserve attribution across initial load and client-side route transitions
  useEffect(() => {
    captureAndPersistAttribution();
  }, [pathname, searchParams]);

  // Global delegated click listener for WhatsApp & phone links (excludes /admin)
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href") || "";
      const lowerHref = href.toLowerCase();

      if (lowerHref.includes("wa.me/") || lowerHref.includes("api.whatsapp.com")) {
        const source =
          anchor.dataset.trackSource ||
          (anchor.closest("section")?.id ? `section_${anchor.closest("section")?.id}` : "whatsapp_link");
        trackWhatsAppClicked(source);
      } else if (lowerHref.startsWith("tel:")) {
        const source =
          anchor.dataset.trackSource ||
          (anchor.closest("footer") ? "footer" : "phone_link");
        trackPhoneClicked(source);
      }
    };

    document.addEventListener("click", handleDocumentClick, { capture: true });
    return () => document.removeEventListener("click", handleDocumentClick, { capture: true });
  }, []);

  return null;
}

export function GoogleTagManagerTracker() {
  return (
    <Suspense fallback={null}>
      <AttributionAndClickListener />
    </Suspense>
  );
}
