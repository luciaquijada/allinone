import { accountClient } from "../../database";
import { bilingual } from "../../translation.mjs";

export const runtime = "nodejs";
export const maxDuration = 90;
export async function POST(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  if (!(await accountClient())) return new Response(null, { status: 403 });
  try {
    const { text, source } = await request.json();
    if (
      typeof text !== "string" ||
      !text.trim() ||
      text.length > 320 ||
      !["auto", "es", "en"].includes(source)
    )
      return new Response(null, { status: 400 });
    const result = await bilingual(text.trim(), source);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Translation unavailable", error.name);
    return new Response(null, { status: 503 });
  }
}
