export const dynamic = "force-static";

export function GET() {
  return Response.json({ ok: true, mode: "local-first", version: "v4.2.1" });
}
