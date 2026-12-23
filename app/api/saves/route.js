import { after } from "next/server";
import { accountClient } from "../../database";
import { privateUrl } from "../../../extension/links.mjs";
import { suggestCategory } from "../../classify.mjs";
import { fetchRepository, repository } from "../../github.mjs";
import { websiteMetadata } from "../metadata/website.mjs";

export const runtime = "nodejs";
export const maxDuration = 90;
const origin = "chrome-extension://hkbjokjammbkjimicihacojkoajiclef";
function reply(status, body = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function enrich(db, id, url) {
  // A manual edit clears pending. Never overwrite it, even after a slow translation.
  const patch = { pending: false };
  try {
    const signal = AbortSignal.timeout(6000);
    const repo = repository(url);
    const data = repo
      ? await fetchRepository(repo.path, signal)
      : await websiteMetadata(url, signal);
    if (data.title) patch.title = data.title;
    patch.category = suggestCategory(url, data.title, data.description);
    if (data.description) {
      patch.description = data.description;
      const { bilingual } = await import("../../translation.mjs");
      const pair = await bilingual(data.description);
      patch.description = pair.description;
      patch.description_en = pair.description_en;
    }
  } catch {
    // The local title and URL are sufficient when a site blocks previews.
  } finally {
    await db
      .from("allinone_saves")
      .update(patch)
      .eq("id", id)
      .eq("pending", true);
  }
}

export async function POST(request) {
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("content-type") !== "application/json"
  )
    return reply(403);
  const db = await accountClient();
  if (!db) return reply(401);
  const data = await request.json().catch(() => null);
  if (data?.undo) {
    if (typeof data.undo !== "string" || !/^[a-f0-9-]{36}$/i.test(data.undo))
      return reply(400);
    const { error } = await db
      .from("allinone_saves")
      .delete()
      .eq("id", data.undo)
      .gte("created_at", new Date(Date.now() - 60000).toISOString())
      .select("id")
      .single();
    return reply(error ? 409 : 200);
  }
  const url = typeof data?.url === "string" && privateUrl(data.url);
  if (!url || typeof data.title !== "string") return reply(422);
  const title = Array.from(data.title.trim() || new URL(url).hostname)
    .slice(0, 80)
    .join("");
  const { data: row, error } = await db
    .from("allinone_saves")
    .insert({
      url,
      title,
      category: suggestCategory(url, title),
      pending: true,
    })
    .select("id")
    .single();
  if (error?.code === "23505") return reply(200, { duplicate: true });
  if (error) return reply(503);
  after(() => enrich(db, row.id, url));
  return reply(201, { id: row.id });
}
