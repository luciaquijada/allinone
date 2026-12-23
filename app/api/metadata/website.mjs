import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import ipaddr from "ipaddr.js";
import { Parser } from "htmlparser2";

export function publicAddress(address) {
  const ip = ipaddr.parse(address);
  if (ip.range() !== "unicast") return false;
  return ip.kind() === "ipv4" || ip.match(ipaddr.parse("2000::"), 3);
}

export async function resolveTarget(url, resolve = lookup) {
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.port ||
    url.username ||
    url.password
  )
    throw Error();
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (
    !host.includes(".") ||
    /\.(local|localhost|internal|home|lan)$/i.test(host)
  )
    throw Error();
  const ips = await resolve(host, { all: true });
  if (!ips.length || !ips.every((ip) => publicAddress(ip.address)))
    throw Error();
  return ips.find((ip) => ip.family === 4) ?? ips[0];
}

function requestPage(url, ip, signal) {
  // Pin the validated address while preserving the original Host and TLS name.
  const transport = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    transport
      .get(
        url,
        {
          signal,
          agent: false,
          family: ip.family,
          autoSelectFamily: false,
          lookup: (_host, _options, done) => done(null, ip.address, ip.family),
          headers: {
            Accept: "text/html,application/xhtml+xml",
            "Accept-Encoding": "identity",
            "User-Agent": "allinone/1.0 (link preview)",
          },
        },
        resolve,
      )
      .on("error", reject);
  });
}
export async function websiteMetadata(raw, signal) {
  let url = new URL(raw);
  for (let hop = 0; hop <= 4; hop++) {
    const ip = await resolveTarget(url);
    signal.throwIfAborted();
    const res = await requestPage(url, ip, signal);
    try {
      if (
        [301, 302, 303, 307, 308].includes(res.statusCode) &&
        res.headers.location
      ) {
        url = new URL(res.headers.location, url);
        continue;
      }
      const type = res.headers["content-type"] ?? "";
      if (
        res.statusCode !== 200 ||
        !/^(text\/html|application\/xhtml\+xml)\b/i.test(type)
      )
        throw Error();
      const chunks = [];
      let left = 384 * 1024;
      for await (const chunk of res) {
        const part = chunk.subarray(0, left);
        chunks.push(part);
        left -= part.length;
        if (!left) break;
      }
      const body = Buffer.concat(chunks);
      const charset = /charset\s*=\s*["']?([\w-]+)/i.exec(
        type + " " + body.toString("latin1", 0, 1024),
      )?.[1];
      return extractMetadata(new TextDecoder(charset || "utf-8").decode(body));
    } finally {
      res.destroy();
    }
  }
  throw Error();
}

export function extractMetadata(html) {
  const meta = new Map();
  const text = { title: "", h1: "", p: "" };
  let active = "",
    skip = 0;
  const ignore = new Set([
    "script",
    "style",
    "template",
    "noscript",
    "svg",
    "nav",
    "footer",
    "aside",
  ]);
  const parser = new Parser({
    onopentag(name, attrs) {
      if (ignore.has(name)) skip++;
      if (skip) return;
      if (name === "meta") {
        const key = (attrs.property || attrs.name || "").toLowerCase();
        if (attrs.content?.trim() && !meta.has(key))
          meta.set(key, attrs.content);
      }
      if (Object.hasOwn(text, name) && !text[name].trim()) active = name;
    },
    ontext(value) {
      if (!skip && active) text[active] += value;
    },
    onclosetag(name) {
      if (ignore.has(name)) skip--;
      if (name === active) {
        if (name === "p" && text.p.trim().length < 30) text.p = "";
        active = "";
      }
    },
  });
  parser.end(html);
  const clean = (value) => value.replace(/\s+/g, " ").trim();
  const title = clean(
    meta.get("og:title") ||
      meta.get("twitter:title") ||
      text.title.trim() ||
      text.h1,
  );
  const description = clean(
    meta.get("og:description") ||
      meta.get("description") ||
      meta.get("twitter:description") ||
      text.p,
  );
  const limit = (v, n) =>
    v.length <= n
      ? v
      : v
          .slice(0, n - 1)
          .replace(/[\uD800-\uDBFF]$/, "")
          .trimEnd() + "…";
  return {
    title: limit(title, 80),
    description: limit(description, 160),
    truncated: title.length > 80 || description.length > 160,
  };
}
