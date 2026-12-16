const TOKEN_COOKIE = "seoacademy_form_token";
const ADMIN_COOKIE = "seoacademy_admin_session";
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const WHATSAPP_URL = "https://wa.me/5511996384376?text=Ol%C3%A1%2C%20conheci%20a%20SEO%20Academy%20e%20gostaria%20de%20falar%20com%20voc%C3%AAs.";
const GENERIC_ERROR = "Não foi possível concluir sua inscrição agora. Tente novamente ou fale com a SEO Academy pelo WhatsApp."
const PASSWORD_ITERATIONS = 100000;
const ADMIN_RECOVERY_TOKEN_HASH = "dda67bab7a7ae95951e8ef2cd80d9c53e7e11e6f523affa8d7560b0c61f5a5f3";
const SESSION_HOURS = 12;

function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i >= 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
function randomHex(size = 32) {
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}
function toHex(bytes) { return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join(""); }
function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}
async function sha256(value) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}
async function passwordHash(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations: iterations || PASSWORD_ITERATIONS }, key, 256);
  return toHex(bits);
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function securityHeaders(input = {}) {
  const h = new Headers(input);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("X-Frame-Options", "DENY");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  h.set("Cache-Control", "no-store, max-age=0");
  return h;
}
function htmlResponse(html, status = 200) {
  const h = securityHeaders();
  h.set("Content-Type", "text/html; charset=utf-8");
  h.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  return new Response(html, { status, headers: h });
}
function redirect(url, cookie) {
  const h = securityHeaders({ Location: url });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: h });
}
function adminShell(title, body) {
  const style = '<style>:root{color-scheme:dark;font-family:Inter,"Segoe UI",system-ui,sans-serif;background:#080a0c;color:#edf0f2}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 80% 0%,#1a232c,#080a0c 48%)}a{color:inherit}.wrap{width:min(1100px,calc(100% - 36px));margin:auto;padding:34px 0 60px}.top{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff22;padding-bottom:18px;margin-bottom:30px}.brand,.eyebrow{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#9aa4ad}.title{font-size:clamp(30px,4vw,42px);font-weight:550;letter-spacing:-.04em;margin:0 0 8px}.muted{color:#9aa4ad}.panel,.metric{background:#11161be8;border:1px solid #bec7cf29;border-radius:15px;padding:24px}.auth{max-width:470px;margin:8vh auto}.field{display:grid;gap:8px;margin:17px 0}.field label{font-size:12px;color:#bbc4ca}input,select{background:#090d11;color:#edf0f2;border:1px solid #bec7cf44;border-radius:9px;padding:12px;font:inherit;min-width:0}input{width:100%}button,.btn{border:1px solid #e6ebef88;border-radius:99px;background:#dfe4e7;color:#0b0e11;padding:11px 16px;font:600 13px inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}button.secondary,.btn.secondary{background:transparent;color:#edf0f2;border-color:#bec7cf44}.danger{background:transparent;color:#e1a8a8;border-color:#e1a8a866}.notice{padding:13px 15px;border:1px solid #bec7cf30;border-radius:10px;color:#aab4bc;font-size:13px;line-height:1.5}.error{color:#e1a8a8}.success{color:#9ac7a7}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin:24px 0}.metric{padding:17px}.metric span{display:block;color:#9aa4ad;font-size:12px;margin-bottom:10px}.metric strong{font-size:27px}.toolbar{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:22px 0 14px}.filters{display:flex;gap:8px;flex-wrap:wrap}.search{width:250px}.tablewrap{overflow:auto;border:1px solid #bec7cf29;border-radius:12px}table{width:100%;border-collapse:collapse;min-width:650px}th,td{padding:14px 15px;text-align:left;border-bottom:1px solid #bec7cf22;font-size:13px}th{color:#9aa4ad;font-weight:500}tr:last-child td{border:0}.status{display:inline-block;border-radius:99px;padding:5px 9px;font-size:11px}.active{background:#9ac7a720;color:#9ac7a7}.unsubscribed{background:#e1a8a820;color:#e1a8a8}.empty{text-align:center;color:#9aa4ad;padding:30px}.foot{display:flex;justify-content:space-between;gap:12px;margin-top:16px;color:#9aa4ad;font-size:12px}.right{text-align:right;margin-top:25px}.small{padding:7px 11px;font-size:12px}.link{font-size:13px;text-underline-offset:3px}@media(max-width:700px){.wrap{width:calc(100% - 26px);padding-top:22px}.top{flex-direction:column;gap:12px}.grid{grid-template-columns:1fr}.panel{padding:18px}.foot{flex-direction:column}.search{width:100%}}</style>';
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' + esc(title) + ' | SEO Academy</title>' + style + '</head><body><main class="wrap"><header class="top"><div class="brand">SEO Academy / Administração</div><a class="link" href="/">Ver site público ↗</a></header>' + body + '</main></body></html>';
}
function loginPage(message = "") {
  return adminShell("Acesso administrativo", '<section class="panel auth"><p class="eyebrow">Área restrita</p><h1 class="title">Entrar no painel</h1><p class="muted">Gestão da newsletter SEO Academy.</p>' + (message ? '<p class="notice error">' + esc(message) + '</p>' : '') + '<form method="post" action="/admin/login"><div class="field"><label for="username">Usuário</label><input id="username" name="username" value="admin" autocomplete="username" required></div><div class="field"><label for="password">Senha</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button type="submit" style="width:100%">Entrar no painel</button></form></section>');
}
function setupPage(message = "") {
  return adminShell("Primeiro acesso", '<section class="panel auth"><p class="eyebrow">Configuração inicial</p><h1 class="title">Criar acesso admin</h1><p class="muted">Defina uma senha exclusiva para administrar os contatos.</p><p class="notice">O código de ativação é de uso único e expira em 72 horas. Depois desta etapa, somente a senha criada será necessária.</p>' + (message ? '<p class="notice error">' + esc(message) + '</p>' : '') + '<form method="post" action="/admin/setup"><div class="field"><label for="setup_token">Código de primeiro acesso</label><input id="setup_token" name="setup_token" autocomplete="off" required></div><div class="field"><label for="password">Nova senha (mínimo 14 caracteres)</label><input id="password" name="password" type="password" minlength="14" autocomplete="new-password" required></div><div class="field"><label for="confirm">Confirmar senha</label><input id="confirm" name="confirm" type="password" minlength="14" autocomplete="new-password" required></div><button type="submit" style="width:100%">Ativar acesso administrativo</button></form></section>');
}

function recoveryPage(action) {
  return adminShell("Recuperar acesso", '<section class="panel auth"><p class="eyebrow">Recuperação administrativa</p><h1 class="title">Defina sua senha</h1><p class="muted">Crie uma senha pessoal para acessar a gestão da newsletter. Este link funciona uma única vez.</p><form method="post" action="' + esc(action) + '"><div class="field"><label for="password">Nova senha (mínimo 14 caracteres)</label><input id="password" name="password" type="password" minlength="14" autocomplete="new-password" required></div><div class="field"><label for="confirm">Confirmar nova senha</label><input id="confirm" name="confirm" type="password" minlength="14" autocomplete="new-password" required></div><button type="submit" style="width:100%">Salvar senha e acessar</button></form></section>');
}
async function handleAdminRecovery(request, env, url) {
  const db = env.NEWSLETTER_DB;
  if (!db) return htmlResponse(adminShell("Indisponível", '<section class="panel"><h1 class="title">Recuperação indisponível</h1><p class="muted">Banco de dados não conectado.</p></section>'), 503);
  const token = url.pathname.slice("/admin/recovery/".length);
  if (!token || token.length > 128 || !safeEqual(await sha256(token), ADMIN_RECOVERY_TOKEN_HASH)) return new Response("Not found", { status: 404 });
  const now = new Date().toISOString();
  await db.prepare("INSERT OR IGNORE INTO admin_setup_tokens (id,token_hash,expires_at) VALUES (1,?,?)").bind(ADMIN_RECOVERY_TOKEN_HASH, new Date(Date.now() + 24 * 3600000).toISOString()).run();
  const stored = await db.prepare("SELECT token_hash,expires_at FROM admin_setup_tokens WHERE id=1").first();
  if (!stored || stored.expires_at <= now || !safeEqual(stored.token_hash, ADMIN_RECOVERY_TOKEN_HASH)) {
    return htmlResponse(adminShell("Link expirado", '<section class="panel auth"><h1 class="title">Link expirado ou utilizado</h1><p class="muted">Solicite uma nova recuperação administrativa.</p></section>'), 410);
  }
  if (request.method === "GET") return htmlResponse(recoveryPage(url.pathname));
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const pass = String(form.get("password") || ""), confirm = String(form.get("confirm") || "");
  if (pass.length < 14 || pass.length > 128) return htmlResponse(recoveryPage(url.pathname).replace("Crie uma senha pessoal", "A senha precisa ter entre 14 e 128 caracteres. Crie uma senha pessoal."), 400);
  if (pass !== confirm) return htmlResponse(recoveryPage(url.pathname).replace("Crie uma senha pessoal", "As senhas não coincidem. Tente novamente."), 400);
  const salt = randomHex(16), hashed = await passwordHash(pass, salt, PASSWORD_ITERATIONS);
  const credential = await getCredential(db);
  if (!credential) return htmlResponse(adminShell("Conta não encontrada", '<section class="panel auth"><h1 class="title">Conta administrativa não encontrada</h1><p class="muted">A recuperação precisa ser refeita.</p></section>'), 404);
  await db.batch([
    db.prepare("UPDATE admin_credentials SET salt=?,password_hash=?,iterations=?,must_change=0 WHERE id=1").bind(salt, hashed, PASSWORD_ITERATIONS),
    db.prepare("DELETE FROM admin_sessions"),
    db.prepare("DELETE FROM admin_setup_tokens WHERE id=1")
  ]);
  return redirect(new URL("/admin", request.url).toString(), await createSession(db));
}

function formatDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(d);
}
async function getCredential(db) {
  return db.prepare("SELECT username,salt,password_hash,iterations,must_change FROM admin_credentials WHERE id=1").first();
}
function changePasswordPage(message = "") {
  return adminShell("Definir nova senha", '<section class="panel auth"><p class="eyebrow">Segurança da conta</p><h1 class="title">Defina sua senha</h1><p class="muted">Por segurança, o acesso temporário precisa ser substituído por uma senha sua antes de abrir o painel.</p>' + (message ? '<p class="notice error">' + esc(message) + '</p>' : '') + '<form method="post" action="/admin/change-password"><div class="field"><label for="password">Nova senha (mínimo 14 caracteres)</label><input id="password" name="password" type="password" minlength="14" autocomplete="new-password" required></div><div class="field"><label for="confirm">Confirmar nova senha</label><input id="confirm" name="confirm" type="password" minlength="14" autocomplete="new-password" required></div><button type="submit" style="width:100%">Salvar nova senha</button></form></section>');
}
async function createSession(db) {
  const token = randomHex(32), hash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_HOURS * 3600000).toISOString();
  await db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(new Date().toISOString()).run();
  await db.prepare("INSERT INTO admin_sessions (token_hash,expires_at) VALUES (?,?)").bind(hash, expires).run();
  return ADMIN_COOKIE + "=" + token + "; Path=/admin; Max-Age=" + (SESSION_HOURS * 3600) + "; Secure; HttpOnly; SameSite=Strict";
}
async function isAdmin(request, db) {
  const token = readCookie(request, ADMIN_COOKIE);
  if (!TOKEN_PATTERN.test(token)) return false;
  const hash = await sha256(token);
  return Boolean(await db.prepare("SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>?").bind(hash, new Date().toISOString()).first());
}
function sameOrigin(request, url) { return request.headers.get("Origin") === url.origin; }
async function dashboard(request, db) {
  const url = new URL(request.url), q = (url.searchParams.get("q") || "").trim().slice(0, 120);
  const status = ["all", "active", "unsubscribed"].includes(url.searchParams.get("status")) ? url.searchParams.get("status") : "all";
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1), size = 50, offset = (page - 1) * size;
  const like = "%" + q + "%", where = " WHERE (?='' OR email LIKE ?) AND (?='all' OR status=?)", params = [q, like, status, status];
  const result = await Promise.all([
    db.prepare("SELECT COUNT(*) AS n FROM newsletter_subscribers" + where).bind(...params).first(),
    db.prepare("SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE status='active'").first(),
    db.prepare("SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE status='unsubscribed'").first(),
    db.prepare("SELECT id,email,status,source,subscribed_at FROM newsletter_subscribers" + where + " ORDER BY subscribed_at DESC LIMIT ? OFFSET ?").bind(...params, size, offset).all()
  ]);
  const total = Number(result[0]?.n || 0), active = Number(result[1]?.n || 0), cancelled = Number(result[2]?.n || 0), pages = Math.max(1, Math.ceil(total / size));
  let rows = (result[3]?.results || []).map(r => '<tr><td><strong>' + esc(r.email) + '</strong></td><td>' + esc(formatDate(r.subscribed_at)) + '</td><td><span class="status ' + (r.status === "active" ? 'active">Ativo' : 'unsubscribed">Cancelado') + '</span></td><td>' + esc(r.source) + '</td><td><form method="post" action="/admin/status"><input type="hidden" name="id" value="' + Number(r.id) + '"><input type="hidden" name="status" value="' + (r.status === "active" ? "unsubscribed" : "active") + '"><button class="small ' + (r.status === "active" ? "danger" : "secondary") + '">' + (r.status === "active" ? "Cancelar" : "Reativar") + '</button></form></td></tr>').join("");
  if (!rows) rows = '<tr><td colspan="5" class="empty">Nenhum cadastro encontrado.</td></tr>';
  const pageUrl = n => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status !== "all") p.set("status", status);
    p.set("page", String(n));
    return "/admin?" + p.toString();
  };
  const notice = url.searchParams.get("saved") === "1" ? '<p class="notice success">Status atualizado.</p>' : "";
  const body = '<p class="eyebrow">Painel de contatos</p><h1 class="title">Newsletter</h1><p class="muted">Gerencie inscrições recebidas pelo site da SEO Academy.</p>' + notice +
    '<section class="grid"><article class="metric"><span>Total de contatos</span><strong>' + (active + cancelled) + '</strong></article><article class="metric"><span>Inscrições ativas</span><strong>' + active + '</strong></article><article class="metric"><span>Descadastrados</span><strong>' + cancelled + '</strong></article></section>' +
    '<div class="toolbar"><form class="filters" method="get" action="/admin"><input class="search" type="search" name="q" placeholder="Buscar e-mail..." value="' + esc(q) + '"><select name="status"><option value="all"' + (status === "all" ? " selected" : "") + '>Todos</option><option value="active"' + (status === "active" ? " selected" : "") + '>Ativos</option><option value="unsubscribed"' + (status === "unsubscribed" ? " selected" : "") + '>Cancelados</option></select><button class="secondary">Filtrar</button></form><a class="btn" href="/admin/export.csv">Exportar CSV ↓</a></div>' +
    '<div class="tablewrap"><table><thead><tr><th>E-mail</th><th>Inscrição</th><th>Status</th><th>Origem</th><th>Ação</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="foot"><span>' + total + ' resultado(s) · página ' + page + ' de ' + pages + '</span><span><a class="btn secondary" href="' + pageUrl(Math.max(1, page - 1)) + '">Anterior</a> <a class="btn secondary" href="' + pageUrl(Math.min(pages, page + 1)) + '">Próxima</a></span></div><form class="right" method="post" action="/admin/logout"><button class="secondary">Sair da administração</button></form>';
  return adminShell("Newsletter", body);
}
async function handleAdmin(request, env) {
  const db = env.NEWSLETTER_DB, url = new URL(request.url);
  if (!db) return htmlResponse(adminShell("Indisponível", '<section class="panel"><h1 class="title">Painel indisponível</h1><p class="muted">Banco de dados ainda não conectado.</p></section>'), 503);
  if (url.pathname === "/admin" && request.method === "GET") {
    const credential = await getCredential(db);
    if (!credential) {
      const token = await db.prepare("SELECT id FROM admin_setup_tokens WHERE expires_at>?").bind(new Date().toISOString()).first();
      return token ? htmlResponse(setupPage()) : htmlResponse(adminShell("Configuração expirada", '<section class="panel auth"><h1 class="title">Código expirado</h1><p class="muted">Solicite um novo código de primeiro acesso.</p></section>'), 403);
    }
    if (!(await isAdmin(request, db))) return htmlResponse(loginPage());
    if (Number(credential.must_change || 0) === 1) return redirect(new URL("/admin/change-password", request.url).toString());
    return htmlResponse(await dashboard(request, db));
  }
  if (url.pathname === "/admin/setup" && request.method === "POST") {
    if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
    const form = await request.formData(), code = String(form.get("setup_token") || "").trim().toLowerCase();
    const pass = String(form.get("password") || ""), confirm = String(form.get("confirm") || "");
    if (!TOKEN_PATTERN.test(code)) return htmlResponse(setupPage("Código inválido."), 400);
    if (pass.length < 14 || pass.length > 128) return htmlResponse(setupPage("A senha precisa ter entre 14 e 128 caracteres."), 400);
    if (pass !== confirm) return htmlResponse(setupPage("As senhas não coincidem."), 400);
    if (await getCredential(db)) return htmlResponse(loginPage("A configuração inicial já foi concluída."), 409);
    const setup = await db.prepare("SELECT token_hash FROM admin_setup_tokens WHERE id=1 AND expires_at>?").bind(new Date().toISOString()).first();
    if (!setup || !safeEqual(setup.token_hash, await sha256(code))) return htmlResponse(setupPage("Código inválido ou expirado."), 403);
    const salt = randomHex(16), hashed = await passwordHash(pass, salt, PASSWORD_ITERATIONS);
    await db.batch([
      db.prepare("INSERT INTO admin_credentials (id,username,salt,password_hash,iterations) VALUES (1,'admin',?,?,?)").bind(salt, hashed, PASSWORD_ITERATIONS),
      db.prepare("DELETE FROM admin_setup_tokens WHERE id=1")
    ]);
    return redirect(new URL("/admin", request.url).toString(), await createSession(db));
  }
  if (url.pathname === "/admin/login" && request.method === "POST") {
    if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
    const form = await request.formData(), username = String(form.get("username") || "").trim(), pass = String(form.get("password") || "");
    const credential = await getCredential(db);
    if (!credential || username !== credential.username || !pass || pass.length > 128) return htmlResponse(loginPage("Usuário ou senha incorretos."), 401);
    const attempted = await passwordHash(pass, credential.salt, Number(credential.iterations));
    if (!safeEqual(attempted, credential.password_hash)) return htmlResponse(loginPage("Usuário ou senha incorretos."), 401);
    const destination = Number(credential.must_change || 0) === 1 ? "/admin/change-password" : "/admin";
    return redirect(new URL(destination, request.url).toString(), await createSession(db));
  }
  if (url.pathname === "/admin/change-password" && request.method === "GET") {
    if (!(await isAdmin(request, db))) return htmlResponse(loginPage("Faça login para continuar."), 401);
    return htmlResponse(changePasswordPage());
  }
  if (url.pathname === "/admin/change-password" && request.method === "POST") {
    if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
    if (!(await isAdmin(request, db))) return htmlResponse(loginPage("Sua sessão expirou. Entre novamente."), 401);
    const form = await request.formData(), pass = String(form.get("password") || ""), confirm = String(form.get("confirm") || "");
    if (pass.length < 14 || pass.length > 128) return htmlResponse(changePasswordPage("A senha precisa ter entre 14 e 128 caracteres."), 400);
    if (pass !== confirm) return htmlResponse(changePasswordPage("As senhas não coincidem."), 400);
    const salt = randomHex(16), hashed = await passwordHash(pass, salt, PASSWORD_ITERATIONS);
    await db.batch([
      db.prepare("UPDATE admin_credentials SET salt=?,password_hash=?,iterations=?,must_change=0 WHERE id=1").bind(salt, hashed, PASSWORD_ITERATIONS),
      db.prepare("DELETE FROM admin_sessions")
    ]);
    return redirect(new URL("/admin", request.url).toString(), await createSession(db));
  }
  if (url.pathname === "/admin/logout" && request.method === "POST") {
    if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
    const token = readCookie(request, ADMIN_COOKIE);
    if (TOKEN_PATTERN.test(token)) await db.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await sha256(token)).run();
    return redirect(new URL("/admin", request.url).toString(), ADMIN_COOKIE + "=; Path=/admin; Max-Age=0; Secure; HttpOnly; SameSite=Strict");
  }
  if (!(await isAdmin(request, db))) return htmlResponse(loginPage("Faça login para continuar."), 401);
  if (url.pathname === "/admin/status" && request.method === "POST") {
    if (!sameOrigin(request, url)) return new Response("Forbidden", { status: 403 });
    const form = await request.formData(), id = Number.parseInt(String(form.get("id") || ""), 10), status = String(form.get("status") || "");
    if (!Number.isSafeInteger(id) || id < 1 || !["active", "unsubscribed"].includes(status)) return new Response("Bad request", { status: 400 });
    const result = await db.prepare("UPDATE newsletter_subscribers SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND status<>?").bind(status, id, status).run();
    if (Number(result.meta?.changes || 0) > 0) await db.prepare("INSERT INTO newsletter_events (subscriber_id,event_type,source) VALUES (?,?, 'admin')").bind(id, status === "active" ? "resubscribed" : "unsubscribed").run();
    return redirect(new URL("/admin?saved=1", request.url).toString());
  }
  if (url.pathname === "/admin/export.csv" && request.method === "GET") {
    const data = await db.prepare("SELECT email,status,subscribed_at,source FROM newsletter_subscribers ORDER BY subscribed_at DESC LIMIT 20000").all();
    const cell = v => {
      let s = String(v ?? "");
      if (/^[=+@-]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const lines = [["email", "status", "subscribed_at", "source"], ...(data.results || []).map(r => [r.email, r.status, r.subscribed_at, r.source])];
    const h = securityHeaders({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=seoacademy-newsletter.csv" });
    return new Response("\uFEFF" + lines.map(row => row.map(cell).join(",")).join("\r\n"), { headers: h });
  }
  return new Response("Not found", { status: 404, headers: securityHeaders() });
}

async function renderPage(request, env, token, options = {}) {
  const assetUrl = new URL("/index.html", request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET", headers: { Accept: "text/html" } }));
  if (!assetResponse.ok) return new Response("SEO Academy temporariamente indisponível.", { status: 503, headers: securityHeaders({ "Content-Type": "text/plain; charset=utf-8" }) });
  const type = options.statusType || "", message = options.message || "", email = options.email || "";
  let content = message ? esc(message) : "";
  if (type === "error" && message) content += ' <a href="' + WHATSAPP_URL + '" target="_blank" rel="noopener noreferrer">Falar pelo WhatsApp.</a>';
  let html = (await assetResponse.text()).replaceAll("{{FORM_TOKEN}}", esc(token)).replaceAll("{{EMAIL_VALUE}}", esc(email))
    .replaceAll("{{EMAIL_INVALID_ATTR}}", options.emailInvalid ? 'aria-invalid="true"' : "")
    .replaceAll("{{STATUS_CLASS}}", type ? " newsletter__status--" + type : "")
    .replaceAll("{{STATUS_CONTENT}}", content);
  const h = securityHeaders(assetResponse.headers);
  h.set("Content-Type", "text/html; charset=utf-8");
  h.append("Set-Cookie", TOKEN_COOKIE + "=" + token + "; Path=/; Max-Age=3600; Secure; HttpOnly; SameSite=Lax");
  return new Response(html, { status: options.httpStatus || 200, headers: h });
}
async function handleNewsletter(request, env) {
  const url = new URL(request.url), cookieToken = readCookie(request, TOKEN_COOKIE);
  if (request.headers.get("Origin") !== url.origin || !TOKEN_PATTERN.test(cookieToken)) {
    return renderPage(request, env, TOKEN_PATTERN.test(cookieToken) ? cookieToken : randomHex(32), { statusType: "error", message: GENERIC_ERROR });
  }
  if (Number(request.headers.get("Content-Length") || 0) > 8192) return renderPage(request, env, cookieToken, { statusType: "error", message: GENERIC_ERROR, httpStatus: 413 });
  let form;
  try { form = await request.formData(); } catch { return renderPage(request, env, cookieToken, { statusType: "error", message: GENERIC_ERROR }); }
  const submittedToken = form.get("form_token"), value = form.get("email"), email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (typeof submittedToken !== "string" || submittedToken !== cookieToken) return renderPage(request, env, cookieToken, { statusType: "error", message: GENERIC_ERROR });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return renderPage(request, env, cookieToken, { statusType: "error", message: "Informe um e-mail válido para receber atualizações.", email, emailInvalid: true });
  const db = env.NEWSLETTER_DB;
  if (!db) return renderPage(request, env, cookieToken, { statusType: "error", message: GENERIC_ERROR, email });
  try {
    const existing = await db.prepare("SELECT id,status FROM newsletter_subscribers WHERE email=?").bind(email).first();
    if (existing) {
      if (existing.status !== "active") await db.batch([
        db.prepare("UPDATE newsletter_subscribers SET status='active',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(existing.id),
        db.prepare("INSERT INTO newsletter_events (subscriber_id,event_type,source) VALUES (?,'resubscribed','seoacademy.com.br')").bind(existing.id)
      ]);
    } else {
      const inserted = await db.prepare("INSERT INTO newsletter_subscribers (email,status,source) VALUES (?,'active','seoacademy.com.br') RETURNING id").bind(email).first();
      if (!inserted?.id) throw new Error("Newsletter insert failed");
      await db.prepare("INSERT INTO newsletter_events (subscriber_id,event_type,source) VALUES (?,'subscribed','seoacademy.com.br')").bind(inserted.id).run();
    }
    return renderPage(request, env, cookieToken, { statusType: "success", message: "Inscrição confirmada! Seu e-mail foi cadastrado para receber as próximas atualizações da SEO Academy." });
  } catch {
    return renderPage(request, env, cookieToken, { statusType: "error", message: GENERIC_ERROR, email });
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/admin/recovery/")) return await handleAdminRecovery(request, env, url);
      if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return await handleAdmin(request, env);
      if (url.pathname === "/index.php") return Response.redirect(new URL("/", request.url), 301);
      if (url.pathname === "/" && request.method === "GET") {
        const existing = readCookie(request, TOKEN_COOKIE), token = TOKEN_PATTERN.test(existing) ? existing : randomHex(32);
        return await renderPage(request, env, token);
      }
      if (url.pathname === "/" && request.method === "POST") return await handleNewsletter(request, env);
      return await env.ASSETS.fetch(request);
    } catch (error) {
      const errorName = error && typeof error.name === "string" ? error.name : "Error";
      const errorMessage = error && typeof error.message === "string" ? error.message.slice(0, 240) : "unknown";
      console.error("seoacademy_worker_exception", { path: url.pathname, method: request.method, name: errorName, message: errorMessage });
      const headers = securityHeaders({ "Content-Type": "text/html; charset=utf-8" });
      return new Response("<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Serviço temporariamente indisponível | SEO Academy</title><body style=\"margin:0;background:#080a0c;color:#edf0f2;font:16px system-ui;display:grid;min-height:100vh;place-items:center\"><main style=\"max-width:520px;padding:32px\"><p style=\"letter-spacing:.2em;color:#9aa4ad;font-size:12px\">SEO ACADEMY</p><h1 style=\"font-weight:550\">Não foi possível concluir esta solicitação.</h1><p style=\"color:#9aa4ad;line-height:1.6\">O serviço encontrou uma falha temporária. Atualize a página e tente novamente.</p><a style=\"color:#edf0f2\" href=\"/\">Voltar ao site</a></main></body></html>", { status: 500, headers });
    }
  }
};