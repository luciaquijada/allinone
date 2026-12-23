"use client";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

function withoutParameters(event) {
  const url = new URL(event.url, location.origin);
  if (url.pathname !== "/") return null;
  return { ...event, url: url.origin + url.pathname };
}
export default function Metrics() {
  return (
    <>
      <Analytics beforeSend={withoutParameters} />
      <SpeedInsights beforeSend={withoutParameters} />
    </>
  );
}
