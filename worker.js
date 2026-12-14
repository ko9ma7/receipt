const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Edit-Key",
  "Access-Control-Max-Age": "86400"
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randomToken(byteLength) {
  return base64Url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return base64Url(new Uint8Array(digest));
}

async function readJson(request) {
  const raw = await request.text();
  if (raw.length > 4 * 1024 * 1024) {
    throw new Error("요청 데이터가 4MB를 초과합니다. 영수증 사진 크기를 줄여 주세요.");
  }
  return JSON.parse(raw);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (!env.SHARES) {
      return jsonResponse({ error: "Cloudflare KV 바인딩 SHARES가 설정되지 않았습니다." }, 500);
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/share" && request.method === "POST") {
      try {
        const body = await readJson(request);
        if (!body || !body.data || !Array.isArray(body.data.people) || !Array.isArray(body.data.receipts)) {
          return jsonResponse({ error: "정산 데이터 형식이 올바르지 않습니다." }, 400);
        }

        const id = randomToken(9);
        const editKey = randomToken(32);
        const updatedAt = new Date().toISOString();
        const record = {
          data: body.data,
          editHash: await sha256(editKey),
          updatedAt
        };

        await env.SHARES.put(`share:${id}`, JSON.stringify(record));
        return jsonResponse({ id, editKey, updatedAt }, 201);
      } catch (error) {
        return jsonResponse({ error: error.message || "저장에 실패했습니다." }, 400);
      }
    }

    const match = url.pathname.match(/^\/api\/share\/([A-Za-z0-9_-]{8,32})$/);
    if (!match) return jsonResponse({ error: "요청 경로를 찾을 수 없습니다." }, 404);

    const id = match[1];
    const record = await env.SHARES.get(`share:${id}`, "json");
    if (!record) return jsonResponse({ error: "해당 정산 링크를 찾을 수 없습니다." }, 404);

    if (request.method === "GET") {
      if (url.searchParams.get("edit") === "1") {
        const suppliedKey = request.headers.get("X-Edit-Key") || "";
        if (!suppliedKey || await sha256(suppliedKey) !== record.editHash) {
          return jsonResponse({ error: "작성자 수정 권한이 없습니다. 수정 링크를 확인하세요." }, 401);
        }
      }
      return jsonResponse({ data: record.data, updatedAt: record.updatedAt });
    }

    if (request.method === "PUT") {
      const suppliedKey = request.headers.get("X-Edit-Key") || "";
      if (!suppliedKey || await sha256(suppliedKey) !== record.editHash) {
        return jsonResponse({ error: "작성자 수정 권한이 없습니다. 비공개 수정 링크로 접속하세요." }, 401);
      }

      try {
        const body = await readJson(request);
        if (!body || !body.data || !Array.isArray(body.data.people) || !Array.isArray(body.data.receipts)) {
          return jsonResponse({ error: "정산 데이터 형식이 올바르지 않습니다." }, 400);
        }
        record.data = body.data;
        record.updatedAt = new Date().toISOString();
        await env.SHARES.put(`share:${id}`, JSON.stringify(record));
        return jsonResponse({ ok: true, updatedAt: record.updatedAt });
      } catch (error) {
        return jsonResponse({ error: error.message || "수정 저장에 실패했습니다." }, 400);
      }
    }

    return jsonResponse({ error: "지원하지 않는 요청 방식입니다." }, 405);
  }
};
