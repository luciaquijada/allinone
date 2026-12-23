// Shared by Chrome and Next. Never forward a recovery link or a signed URL.
export function privateUrl(input) {
  try {
    const url = new URL(input);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !url.hostname.includes(".") ||
      /(^|\.)(localhost|local|internal|lan|home)\.?$/i.test(url.hostname) ||
      /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
      /\/(reset-password|auth\/callback|verify-email|magiclink)(\/|$)/i.test(
        url.pathname,
      ) ||
      /(?:token|secret|password|signature|code|session|api[_-]?key)=/i.test(
        decodeURIComponent(url.hash),
      )
    )
      return null;
    for (const key of [...url.searchParams.keys()]) {
      if (
        /token|secret|password|signature|session|api[_-]?key|^code$|^sig$|^key$|^auth$|^jwt$/i.test(
          key,
        )
      )
        return null;
      if (/^(utm_|fbclid$|gclid$|msclkid$)/i.test(key))
        url.searchParams.delete(key);
    }
    if (
      url.hostname === "github.com" &&
      /^\/[^/]+\/[^/]+\/?$/.test(url.pathname)
    )
      url.pathname = url.pathname.replace(/(?:\.git)?\/?$/i, "").toLowerCase();
    return url.href.length <= 2048 ? url.href : null;
  } catch {
    return null;
  }
}
