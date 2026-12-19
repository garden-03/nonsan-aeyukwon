const url = Deno.env.get("SUPABASE_URL");
const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const allowedOrigins = (Deno.env.get("SITE_ORIGIN") || "http://localhost:3000").split(",").map((s) => s.trim()).filter(Boolean);
const limit = 50 * 1024 * 1024;
const formats = {
  "application/pdf": { bytes: [37, 80, 68, 70, 45], extension: "pdf" },
  "image/png": { bytes: [137, 80, 78, 71, 13, 10, 26, 10], extension: "png" },
  "image/jpeg": { bytes: [255, 216, 255], extension: "jpg" },
  "image/gif": { bytes: [71, 73, 70, 56], extension: "gif" },
  "image/webp": { bytes: [82, 73, 70, 70], extension: "webp" },
};

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (origin && !allowedOrigins.includes(origin)) return new Response("Forbidden", { status: 403 });
  const cors = {
    // Requests without an Origin header are not browser CORS requests; echo the primary configured origin or leave empty.
    "Access-Control-Allow-Origin": origin || allowedOrigins[0] || "",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
  const result = (status, body) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return result(405, { error: "Method not allowed" });
  const authorization = req.headers.get("authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) return result(401, { error: "Authentication required" });
  if (!url || !anonKey || !serviceKey) return result(503, { error: "Service unavailable" });

  try {
    const admin = await fetch(url + "/rest/v1/rpc/is_site_admin", {
      method: "POST",
      headers: { apikey: anonKey, authorization, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!admin.ok || await admin.json() !== true) return result(403, { error: "Forbidden" });
    const type = req.headers.get("content-type");
    const format = formats[type];
    if (!format) return result(415, { error: "Unsupported file type" });
    const declaredLength = Number(req.headers.get("content-length"));
    if (declaredLength > limit) return result(413, { error: "File too large" });
    if (!req.body) return result(400, { error: "Missing file" });
    const reader = req.body.getReader();
    const chunks = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) {
        await reader.cancel();
        return result(413, { error: "File too large" });
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    if (format.bytes.some((byte, index) => bytes[index] !== byte) ||
        (type === "image/webp" && (bytes[8] !== 87 || bytes[9] !== 69 || bytes[10] !== 66 || bytes[11] !== 80))) {
      return result(415, { error: "Invalid file contents" });
    }
    const name = crypto.randomUUID() + "." + format.extension;
    const stored = await fetch(url + "/storage/v1/object/site-posts/" + name, {
      method: "POST",
      headers: { apikey: serviceKey, authorization: "Bearer " + serviceKey, "Content-Type": type, "x-upsert": "false" },
      body: bytes,
    });
    if (!stored.ok) return result(502, { error: "Storage failed" });
    return result(200, { url: url + "/storage/v1/object/public/site-posts/" + name });
  } catch (error) {
    console.error("Site attachment upload failed", error);
    return result(502, { error: "Upload failed" });
  }
});
