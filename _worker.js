const TOKEN_COOKIE = "seoacademy_form_token";
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const WHATSAPP_URL = "https://wa.me/5511996384376?text=Ol%C3%A1%2C%20conheci%20a%20SEO%20Academy%20e%20gostaria%20de%20falar%20com%20voc%C3%AAs.";
const GENERIC_ERROR = "O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.";

function readCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) return part.slice(separator + 1).trim();
  }
  return "";
}

function createToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function securityHeaders(headers) {
  const result = new Headers(headers);
  result.set("X-Content-Type-Options", "nosniff");
  result.set("Referrer-Policy", "strict-origin-when-cross-origin");
  result.set("X-Frame-Options", "DENY");
  result.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  result.set("Cache-Control", "no-store, max-age=0");
  return result;
}

async function renderPage(request, env, token, options = {}) {
  const assetUrl = new URL("/index.html", request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, {
    method: "GET",
    headers: { Accept: "text/html" }
  }));

  if (!assetResponse.ok) {
    return new Response("SEO Academy temporariamente indisponível.", {
      status: 503,
      headers: securityHeaders({ "Content-Type": "text/plain; charset=utf-8" })
    });
  }

  let html = await assetResponse.text();
  const statusType = options.statusType || "";
  const message = options.message || "";
  const email = options.email || "";
  const statusClass = statusType ? " newsletter__status--" + statusType : "";
  let statusContent = message ? escapeHtml(message) : "";

  if (statusType === "error" && message) {
    statusContent += ' <a href="' + WHATSAPP_URL + '" target="_blank" rel="noopener noreferrer" aria-label="Falar com a SEO Academy pelo WhatsApp">Falar pelo WhatsApp.</a>';
  }

  html = html
    .replaceAll("{{FORM_TOKEN}}", escapeHtml(token))
    .replaceAll("{{EMAIL_VALUE}}", escapeHtml(email))
    .replaceAll("{{EMAIL_INVALID_ATTR}}", options.emailInvalid ? 'aria-invalid="true"' : "")
    .replaceAll("{{STATUS_CLASS}}", statusClass)
    .replaceAll("{{STATUS_CONTENT}}", statusContent);

  const headers = securityHeaders(assetResponse.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.append("Set-Cookie", TOKEN_COOKIE + "=" + token + "; Path=/; Max-Age=3600; Secure; HttpOnly; SameSite=Lax");
  return new Response(html, { status: options.httpStatus || 200, headers });
}

async function handleNewsletter(request, env) {
  const url = new URL(request.url);
  const cookieToken = readCookie(request, TOKEN_COOKIE);
  const origin = request.headers.get("Origin");

  if (origin !== url.origin || !TOKEN_PATTERN.test(cookieToken)) {
    const replacementToken = TOKEN_PATTERN.test(cookieToken) ? cookieToken : createToken();
    return renderPage(request, env, replacementToken, {
      statusType: "error",
      message: GENERIC_ERROR
    });
  }

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 8192) {
    return renderPage(request, env, cookieToken, {
      statusType: "error", message: GENERIC_ERROR, httpStatus: 413
    });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return renderPage(request, env, cookieToken, {
      statusType: "error", message: GENERIC_ERROR
    });
  }

  const submittedToken = form.get("form_token");
  const emailValue = form.get("email");
  const email = typeof emailValue === "string" ? emailValue.trim() : "";

  if (typeof submittedToken !== "string" || submittedToken !== cookieToken) {
    return renderPage(request, env, cookieToken, {
      statusType: "error", message: GENERIC_ERROR
    });
  }

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  if (!validEmail) {
    return renderPage(request, env, cookieToken, {
      statusType: "error",
      message: "Informe um e-mail válido para solicitar acesso.",
      email,
      emailInvalid: true
    });
  }

  const endpoint = String(env.NEWSLETTER_ENDPOINT || "").trim();
  let endpointUrl;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    endpointUrl = null;
  }

  if (!endpointUrl || endpointUrl.protocol !== "https:") {
    return renderPage(request, env, cookieToken, {
      statusType: "error", message: GENERIC_ERROR, email
    });
  }

  try {
    const response = await fetch(endpointUrl.toString(), {
      method: "POST",
      headers: {
        Accept: "application/json, text/plain, */*",
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
      },
      body: new URLSearchParams({ email }).toString(),
      redirect: "manual",
      signal: AbortSignal.timeout(12000)
    });

    if (response.status >= 200 && response.status < 300) {
      return renderPage(request, env, cookieToken, {
        statusType: "success",
        message: "Sua solicitação de acesso foi recebida."
      });
    }
  } catch {
    // Do not expose upstream details or email addresses in runtime logs or responses.
  }

  return renderPage(request, env, cookieToken, {
    statusType: "error", message: GENERIC_ERROR, email
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/index.php") {
      return Response.redirect(new URL("/", request.url), 301);
    }

    if (url.pathname === "/" && request.method === "GET") {
      const existing = readCookie(request, TOKEN_COOKIE);
      const token = TOKEN_PATTERN.test(existing) ? existing : createToken();
      return renderPage(request, env, token);
    }

    if (url.pathname === "/" && request.method === "POST") {
      return handleNewsletter(request, env);
    }

    return env.ASSETS.fetch(request);
  }
};