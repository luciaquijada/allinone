"use client";
import { useEffect } from "react";

// Supabase may fall back to the Site URL instead of the requested route.
export default function Activation() {
  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has("access_token") || params.has("error")) {
      const path =
        params.get("type") === "recovery" ||
        (params.has("error") && params.get("type") !== "signup")
          ? "/reset-password"
          : "/signup";
      location.replace(path + location.hash);
    }
  }, []);
  return null;
}
