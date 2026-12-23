import { accountClient } from "../../database";
import { websiteMetadata } from "./website.mjs";

export const runtime = "nodejs";
export async function POST(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  if (!(await accountClient())) return new Response(null, { status: 403 });
  try {
    const { url } = await request.json();
    if (typeof url !== "string" || url.length > 2048) throw Error();
    const data = await websiteMetadata(
      url,
      AbortSignal.any([request.signal, AbortSignal.timeout(5200)]),
    );
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 422 });
  }
}
