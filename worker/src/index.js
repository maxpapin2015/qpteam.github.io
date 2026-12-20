const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", ...headers }
});

function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(secret, payload) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64UrlEncode(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
}

async function createSession(env, login) {
  const payload = JSON.stringify({ login, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  const encoded = base64UrlEncode(new TextEncoder().encode(payload));
  return `${encoded}.${await sign(env.SESSION_SECRET, encoded)}`;
}

async function verifySession(env, request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)qp_session=([^;]+)/);
  if (!match) return null;
  const [encoded, signature] = match[1].split(".");
  if (!encoded || !signature) return null;
  const expected = await sign(env.SESSION_SECRET, encoded);
  if (signature !== expected) return null;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))) } catch { return null; }
  if (payload.exp < Date.now() || payload.login !== env.ADMIN_LOGIN) return null;
  return payload;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/auth/login") {
      if (!env.GITHUB_CLIENT_ID) return json({ error: "GitHub OAuth is not configured" }, 503);
      const state = crypto.randomUUID();
      await env.DATA_KV.put(`oauth:${state}`, "1", { expirationTtl: 600 });
      const redirect = new URL("https://github.com/login/oauth/authorize");
      redirect.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      redirect.searchParams.set("redirect_uri", `${url.origin}/api/auth/callback`);
      redirect.searchParams.set("scope", "repo");
      redirect.searchParams.set("state", state);
      return Response.redirect(redirect.toString(), 302);
    }
    if (url.pathname === "/api/auth/callback") {
      const code = url.searchParams.get("code"), state = url.searchParams.get("state");
      if (!code || !state || !await env.DATA_KV.get(`oauth:${state}`)) return json({ error: "Invalid OAuth state" }, 400);
      await env.DATA_KV.delete(`oauth:${state}`);
      const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "accept": "application/json", "content-type": "application/json" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${url.origin}/api/auth/callback` })
      });
      const tokenData = await tokenResponse.json();
      if (!tokenData.access_token) return json({ error: "GitHub authentication failed" }, 401);
      const userResponse = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${tokenData.access_token}`, "user-agent": "QP-Team-Portal", accept: "application/vnd.github+json" } });
      const user = await userResponse.json();
      if (user.login !== env.ADMIN_LOGIN) return json({ error: "Forbidden" }, 403);
      const session = await createSession(env, user.login);
      await env.DATA_KV.put(`github-token:${session}`, tokenData.access_token, { expirationTtl: 7 * 24 * 60 * 60 });
      return new Response(null, { status: 302, headers: { location: "/admin/", "set-cookie": `qp_session=${session}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}` } });
    }
    if (url.pathname === "/api/auth/me") {
      const session = await verifySession(env, request);
      return json(session ? { authorized: true, login: session.login } : { authorized: false }, session ? 200 : 401);
    }
    if (url.pathname === "/api/auth/logout") {
      return new Response(null, { status: 302, headers: { location: "/admin/", "set-cookie": "qp_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" } });
    }
    const session = await verifySession(env, request);
    if (!session) return json({ error: "Unauthorized" }, 401);
    if (url.pathname === "/api/products" && request.method === "GET") return json(JSON.parse(await env.DATA_KV.get("products") || "[]"));
    if (url.pathname === "/api/products" && request.method === "PUT") {
      const products = await request.json();
      await env.DATA_KV.put("products", JSON.stringify(products));
      return json({ ok: true });
    }
    if (url.pathname === "/api/release" && request.method === "POST") {
      const token = await env.DATA_KV.get(`github-token:${request.headers.get("cookie")?.match(/qp_session=([^;]+)/)?.[1]}`);
      if (!token) return json({ error: "GitHub token unavailable" }, 401);
      const form = await request.formData();
      const name = form.get("name"), tag = form.get("tag"), version = form.get("version"), body = form.get("body"), file = form.get("file");
      if (!name || !tag || !version || !file || typeof file.name !== "string") return json({ error: "Missing release fields" }, 400);
      const repo = "maxpapin2015/qpteam.github.io";
      const releaseResponse = await fetch(`https://api.github.com/repos/${repo}/releases`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "user-agent": "QP-Team-Portal", accept: "application/vnd.github+json" },
        body: JSON.stringify({ tag_name: tag, name: `${name} ${version}`, body: body || "", draft: false, prerelease: false })
      });
      if (!releaseResponse.ok) return json({ error: "GitHub release creation failed", details: await releaseResponse.text() }, 502);
      const release = await releaseResponse.json();
      const uploadResponse = await fetch(release.upload_url.replace("{?name,label}", `?name=${encodeURIComponent(file.name)}`), {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "user-agent": "QP-Team-Portal", accept: "application/vnd.github+json", "content-type": file.type || "application/octet-stream" },
        body: await file.arrayBuffer()
      });
      if (!uploadResponse.ok) return json({ error: "Asset upload failed", details: await uploadResponse.text() }, 502);
      return json({ ok: true, release: release.html_url, asset: await uploadResponse.json() });
    }
    return json({ error: "Not found" }, 404);
  }
};
