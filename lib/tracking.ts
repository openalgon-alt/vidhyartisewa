export const GTM_ID = "GTM-PR4WB53F";

const ATTRIBUTION_STORAGE_KEY = "vidhyarthi_attribution_v1";

const PII_KEYS = new Set([
  "name",
  "full_name",
  "fullname",
  "student_name",
  "phone",
  "mobile",
  "mobile_number",
  "telephone",
  "email",
  "email_address",
  "pcb",
  "pcb_score",
  "marks",
  "twelfth",
  "tenth",
  "message",
  "otp",
  "verificationtoken",
  "verifiedsignature",
]);

export interface AttributionData {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_page_url?: string;
  referrer_url?: string;
  last_page_url?: string;
  captured_at?: string;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

/**
 * Strips any potential PII query parameters from a URL before sending to dataLayer or storing.
 */
export function sanitizeUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  try {
    const parsed = new URL(rawUrl, typeof window !== "undefined" ? window.location.origin : "https://vidhyarthisewa.com");
    const keysToDelete: string[] = [];
    parsed.searchParams.forEach((_, key) => {
      if (PII_KEYS.has(key.toLowerCase())) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach((k) => parsed.searchParams.delete(k));
    return parsed.toString();
  } catch {
    return rawUrl.split("?")[0] || "";
  }
}

function readStoredAttribution(): AttributionData {
  if (typeof window === "undefined") return {};
  try {
    const raw =
      window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY) ||
      window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredAttribution(data: AttributionData): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(data);
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  try {
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Captures Google Ads click IDs, UTM parameters, landing page URL, and referrer URL.
 * Preserves original first-touch attribution across client-side page navigation and only
 * updates click/UTM parameters when explicit non-empty values appear in the current URL.
 */
export function captureAndPersistAttribution(): AttributionData {
  if (typeof window === "undefined") return {};

  const existing = readStoredAttribution();
  const params = new URLSearchParams(window.location.search);
  const currentSanitizedUrl = sanitizeUrl(window.location.href);

  const incoming: Partial<AttributionData> = {};
  const paramKeys = [
    "gclid",
    "gbraid",
    "wbraid",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
  ] as const;

  for (const key of paramKeys) {
    const val = params.get(key)?.trim();
    if (val) {
      incoming[key] = val;
    }
  }

  // Referrer: capture external referrer on first visit; never overwrite with same-origin navigation
  let externalReferrer = existing.referrer_url || "";
  if (!externalReferrer && document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin !== window.location.origin) {
        externalReferrer = sanitizeUrl(document.referrer);
      }
    } catch {
      // Ignore malformed referrer
    }
  }

  const merged: AttributionData = {
    gclid: incoming.gclid || existing.gclid || "",
    gbraid: incoming.gbraid || existing.gbraid || "",
    wbraid: incoming.wbraid || existing.wbraid || "",
    utm_source: incoming.utm_source || existing.utm_source || "",
    utm_medium: incoming.utm_medium || existing.utm_medium || "",
    utm_campaign: incoming.utm_campaign || existing.utm_campaign || "",
    utm_term: incoming.utm_term || existing.utm_term || "",
    utm_content: incoming.utm_content || existing.utm_content || "",
    landing_page_url: existing.landing_page_url || currentSanitizedUrl,
    referrer_url: externalReferrer,
    last_page_url: currentSanitizedUrl,
    captured_at: existing.captured_at || new Date().toISOString(),
  };

  writeStoredAttribution(merged);
  return merged;
}

/**
 * Returns the persisted attribution object (capturing current page context if none exists yet).
 */
export function getStoredAttribution(): AttributionData {
  if (typeof window === "undefined") return {};
  const existing = readStoredAttribution();
  if (!existing.landing_page_url) {
    return captureAndPersistAttribution();
  }
  return existing;
}

/**
 * Builds the standardized attribution fields stored inside Supabase `leads.preferences`.
 */
export function buildAttributionPreferences(currentUrl?: string): Record<string, unknown> {
  const attr = getStoredAttribution();
  const safeCurrentUrl =
    currentUrl ||
    (typeof window !== "undefined" ? sanitizeUrl(window.location.href) : "");

  return {
    page_url: safeCurrentUrl,
    utm_source: attr.utm_source || "",
    utm_medium: attr.utm_medium || "",
    utm_campaign: attr.utm_campaign || "",
    utm_term: attr.utm_term || "",
    utm_content: attr.utm_content || "",
    gclid: attr.gclid || "",
    gbraid: attr.gbraid || "",
    wbraid: attr.wbraid || "",
    landing_page_url: attr.landing_page_url || safeCurrentUrl,
    referrer_url: attr.referrer_url || "",
    attribution: attr,
  };
}

/**
 * Pushes a sanitized event payload to window.dataLayer without any PII.
 */
export function pushToDataLayer(payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(payload)) {
    if (PII_KEYS.has(key.toLowerCase())) continue;
    if (value !== undefined && value !== null && value !== "") {
      sanitized[key] = value;
    }
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(sanitized);
}

export function trackScholarshipFormOpened(source: string, course?: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "scholarship_form_opened",
    enquiry_type: "scholarship",
    form_source: source,
    course: course || undefined,
    page_location: sanitizeUrl(window.location.href),
  });
}

export function trackScholarshipLeadSubmitted(course: string, college?: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "scholarship_lead_submitted",
    enquiry_type: "scholarship",
    course: course || "Nursing & Healthcare",
    college: college || undefined,
    page_location: sanitizeUrl(window.location.href),
  });
}

export function trackAdmissionLeadSubmitted(course: string, source: string, college?: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "admission_lead_submitted",
    enquiry_type: "admission",
    course: course || "General Admission",
    form_source: source,
    college: college || undefined,
    page_location: sanitizeUrl(window.location.href),
  });
}

export function trackWhatsAppClicked(source?: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "whatsapp_clicked",
    contact_channel: "whatsapp",
    click_source: source || "website_link",
    page_location: sanitizeUrl(window.location.href),
  });
}

export function trackPhoneClicked(source?: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "phone_clicked",
    contact_channel: "phone",
    click_source: source || "website_link",
    page_location: sanitizeUrl(window.location.href),
  });
}

export function trackCollegeProfileViewed(collegeSlug: string, collegeName: string): void {
  if (typeof window === "undefined") return;
  pushToDataLayer({
    event: "college_profile_viewed",
    college_slug: collegeSlug,
    college_name: collegeName,
    page_location: sanitizeUrl(window.location.href),
  });
}
