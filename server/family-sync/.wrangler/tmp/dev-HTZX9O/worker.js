var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var MAX_DOC = 4e5;
var MAX_MEMBERS = 8;
var CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
var json = /* @__PURE__ */ __name((body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors } }), "json");
var fail = /* @__PURE__ */ __name((status, error) => json({ error }, status), "fail");
var rand = /* @__PURE__ */ __name((n) => crypto.getRandomValues(new Uint8Array(n)), "rand");
var newCode = /* @__PURE__ */ __name(() => Array.from(rand(8), (b) => CODE_ABC[b % CODE_ABC.length]).join(""), "newCode");
var newToken = /* @__PURE__ */ __name(() => Array.from(rand(32), (b) => b.toString(16).padStart(2, "0")).join(""), "newToken");
var newId = /* @__PURE__ */ __name(() => Array.from(rand(12), (b) => b.toString(16).padStart(2, "0")).join(""), "newId");
async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256, "sha256");
var cleanCode = /* @__PURE__ */ __name((c) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""), "cleanCode");
function cleanMember(m) {
  const name = String(m?.name ?? "").trim().slice(0, 20);
  const emoji = String(m?.emoji ?? "\u{1F642}").slice(0, 8);
  return name ? { name, emoji } : null;
}
__name(cleanMember, "cleanMember");
async function readBody(req) {
  const text = await req.text();
  if (text.length > MAX_DOC + 2e3) throw new Error("too_large");
  return text ? JSON.parse(text) : {};
}
__name(readBody, "readBody");
var worker_default = {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    let body = {};
    try {
      if (req.method === "POST" || req.method === "PUT") body = await readBody(req);
    } catch (e) {
      return fail(e.message === "too_large" ? 413 : 400, e.message === "too_large" ? "too_large" : "bad_json");
    }
    if (req.method === "POST" && parts.length === 1 && parts[0] === "family") {
      const member = cleanMember(body.member);
      if (!member) return fail(400, "name_required");
      const familyId = newId();
      const code = await claimCode(env, familyId);
      return env.FAMILY.get(env.FAMILY.idFromName(familyId)).fetch("https://do/create", {
        method: "POST",
        body: JSON.stringify({ familyId, code, member, doc: body.doc ?? null })
      });
    }
    if (req.method === "POST" && parts.length === 1 && parts[0] === "join") {
      const member = cleanMember(body.member);
      const code = cleanCode(body.code);
      if (!member) return fail(400, "name_required");
      if (code.length !== 8) return fail(404, "code_not_found");
      const r = await env.CODE.get(env.CODE.idFromName(code)).fetch("https://do/get");
      const { familyId } = await r.json();
      if (!familyId) return fail(404, "code_not_found");
      return env.FAMILY.get(env.FAMILY.idFromName(familyId)).fetch("https://do/join", { method: "POST", body: JSON.stringify({ code, member }) });
    }
    if (parts[0] === "family" && parts[1] && /^[0-9a-f]{24}$/.test(parts[1])) {
      const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!token) return fail(401, "token_required");
      const stub = env.FAMILY.get(env.FAMILY.idFromName(parts[1]));
      const action = parts[2] ?? (req.method === "GET" ? "get" : req.method === "PUT" ? "put" : "");
      if (!["get", "put", "leave", "code"].includes(action)) return fail(404, "not_found");
      if (action === "code") {
        const code = await claimCode(env, parts[1]);
        body = { code };
      }
      return stub.fetch(`https://do/${action}`, { method: "POST", headers: { "X-Token": token }, body: JSON.stringify(body) });
    }
    return fail(404, "not_found");
  }
};
async function claimCode(env, familyId) {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await env.CODE.get(env.CODE.idFromName(code)).fetch("https://do/claim", { method: "POST", body: JSON.stringify({ familyId }) });
    if (r.ok) return code;
  }
  throw new Error("code_exhausted");
}
__name(claimCode, "claimCode");
var InviteCode = class {
  static {
    __name(this, "InviteCode");
  }
  constructor(state) {
    this.storage = state.storage;
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/get") return json({ familyId: await this.storage.get("familyId") ?? null });
    if (path === "/claim") {
      if (await this.storage.get("familyId")) return fail(409, "taken");
      const { familyId } = await req.json();
      await this.storage.put("familyId", familyId);
      return json({ ok: true });
    }
    if (path === "/release") {
      await this.storage.delete("familyId");
      return json({ ok: true });
    }
    return fail(404, "not_found");
  }
};
var Family = class {
  static {
    __name(this, "Family");
  }
  constructor(state, env) {
    this.storage = state.storage;
    this.env = env;
  }
  async load() {
    const [meta, doc, members] = await Promise.all([this.storage.get("meta"), this.storage.get("doc"), this.storage.get("members")]);
    return { meta, doc: doc ?? null, members: members ?? [] };
  }
  /** 토큰으로 구성원을 찾아요 */
  async who(req, members) {
    const token = req.headers.get("X-Token") ?? "";
    const hash = await sha256(token);
    return members.find((m) => m.tokenHash === hash) ?? null;
  }
  view(meta, doc, members, me) {
    return {
      familyId: meta.familyId,
      code: meta.code,
      version: meta.version,
      doc,
      members: members.map(({ tokenHash, ...m }) => m),
      memberId: me?.id
    };
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    const body = await req.json().catch(() => ({}));
    let { meta, doc, members } = await this.load();
    if (path === "/create") {
      if (meta) return fail(409, "exists");
      const token = newToken();
      const me2 = { id: newId(), ...body.member, tokenHash: await sha256(token), joinedAt: Date.now() };
      meta = { familyId: body.familyId, code: body.code, version: body.doc ? 1 : 0, createdAt: Date.now() };
      members = [me2];
      doc = body.doc && JSON.stringify(body.doc).length <= MAX_DOC ? body.doc : null;
      await this.storage.put({ meta, doc, members });
      return json({ ...this.view(meta, doc, members, me2), token });
    }
    if (!meta) return fail(404, "family_not_found");
    if (path === "/join") {
      if (body.code !== meta.code) return fail(404, "code_not_found");
      if (members.length >= MAX_MEMBERS) return fail(403, "family_full");
      const token = newToken();
      const me2 = { id: newId(), ...body.member, tokenHash: await sha256(token), joinedAt: Date.now() };
      members = [...members, me2];
      await this.storage.put("members", members);
      return json({ ...this.view(meta, doc, members, me2), token });
    }
    const me = await this.who(req, members);
    if (!me) return fail(403, "not_member");
    if (path === "/get") return json(this.view(meta, doc, members, me));
    if (path === "/put") {
      if (body.baseVersion !== meta.version) return json({ error: "conflict", ...this.view(meta, doc, members, me) }, 409);
      if (!body.doc || JSON.stringify(body.doc).length > MAX_DOC) return fail(413, "too_large");
      doc = body.doc;
      meta = { ...meta, version: meta.version + 1, updatedAt: Date.now(), updatedBy: me.id };
      await this.storage.put({ meta, doc });
      return json(this.view(meta, doc, members, me));
    }
    if (path === "/leave") {
      members = members.filter((m) => m.id !== me.id);
      if (!members.length) {
        await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch("https://do/release", { method: "POST" });
        await this.storage.deleteAll();
      } else {
        await this.storage.put("members", members);
      }
      return json({ ok: true });
    }
    if (path === "/code") {
      await this.env.CODE.get(this.env.CODE.idFromName(meta.code)).fetch("https://do/release", { method: "POST" });
      meta = { ...meta, code: body.code };
      await this.storage.put("meta", meta);
      return json(this.view(meta, doc, members, me));
    }
    return fail(404, "not_found");
  }
};

// ../../../../../root/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../../root/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-CXduYr/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../../root/.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-CXduYr/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Family,
  InviteCode,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
