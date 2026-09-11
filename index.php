<?php
declare(strict_types=1);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start([
        'cookie_httponly' => true,
        'cookie_samesite' => 'Lax',
    ]);
}

const WHATSAPP_URL = 'https://wa.me/5511996384376?text=Ol%C3%A1%2C%20conheci%20a%20SEO%20Academy%20e%20gostaria%20de%20falar%20com%20voc%C3%AAs.';
const SITE_TITLE = 'SEO Academy | Pesquisa em SEO, Busca e Inteligência Artificial';
const SITE_DESCRIPTION = 'Centro privado de pesquisa e inovação dedicado a SEO, mecanismos de busca e inteligência artificial.';

/** Escape values that are rendered back into the page. */
function escapeHtml(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Returns an optional absolute site URL supplied by the deployment.
 * Keeping this server-side avoids publishing an invented canonical URL.
 */
function configuredSiteUrl(): ?string
{
    $siteUrl = trim((string) getenv('SITE_URL'));

    if ($siteUrl === '' || filter_var($siteUrl, FILTER_VALIDATE_URL) === false) {
        return null;
    }

    return rtrim($siteUrl, '/');
}

/** Only accept secure web endpoints for newsletter requests. */
function isValidNewsletterEndpoint(string $endpoint): bool
{
    if (filter_var($endpoint, FILTER_VALIDATE_URL) === false) {
        return false;
    }

    $parts = parse_url($endpoint);

    return is_array($parts) && strtolower((string) ($parts['scheme'] ?? '')) === 'https';
}

/**
 * Sends the email to the endpoint configured by NEWSLETTER_ENDPOINT.
 * The endpoint receives a URL-encoded POST body with one field: email.
 * No success state is returned unless the endpoint answers with a 2xx status.
 *
 * @return array{success: bool, message: string}
 */
function requestNewsletterAccess(string $endpoint, string $email): array
{
    if (!function_exists('curl_init')) {
        return [
            'success' => false,
            'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
        ];
    }

    $request = curl_init($endpoint);

    if ($request === false) {
        return [
            'success' => false,
            'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
        ];
    }

    curl_setopt_array($request, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query(['email' => $email], '', '&', PHP_QUERY_RFC3986),
        CURLOPT_HTTPHEADER => [
            'Accept: application/json, text/plain, */*',
            'Content-Type: application/x-www-form-urlencoded; charset=UTF-8',
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    ]);

    $response = curl_exec($request);
    $statusCode = (int) curl_getinfo($request, CURLINFO_RESPONSE_CODE);
    curl_close($request);

    if ($response !== false && $statusCode >= 200 && $statusCode < 300) {
        return [
            'success' => true,
            'message' => 'Sua solicitação de acesso foi recebida.',
        ];
    }

    return [
        'success' => false,
        'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
    ];
}

$siteUrl = configuredSiteUrl();
$newsletterEndpoint = trim((string) getenv('NEWSLETTER_ENDPOINT'));
$email = '';
$formStatus = null;
$emailInvalid = false;

if (!isset($_SESSION['newsletter_form_token']) || !is_string($_SESSION['newsletter_form_token'])) {
    $_SESSION['newsletter_form_token'] = bin2hex(random_bytes(32));
}

$formToken = $_SESSION['newsletter_form_token'];
session_write_close();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim((string) ($_POST['email'] ?? ''));
    $submittedToken = $_POST['form_token'] ?? '';

    if (!is_string($submittedToken) || !hash_equals($formToken, $submittedToken)) {
        $formStatus = [
            'type' => 'error',
            'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
        ];
    } elseif ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        $emailInvalid = true;
        $formStatus = [
            'type' => 'error',
            'message' => 'Informe um e-mail válido para solicitar acesso.',
        ];
    } elseif ($newsletterEndpoint === '') {
        $formStatus = [
            'type' => 'error',
            'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
        ];
    } elseif (!isValidNewsletterEndpoint($newsletterEndpoint)) {
        $formStatus = [
            'type' => 'error',
            'message' => 'O acesso ainda não pôde ser solicitado. Fale com a SEO Academy pelo WhatsApp.',
        ];
    } else {
        $result = requestNewsletterAccess($newsletterEndpoint, $email);
        $formStatus = [
            'type' => $result['success'] ? 'success' : 'error',
            'message' => $result['message'],
        ];
    }
}

$organization = [
    '@context' => 'https://schema.org',
    '@type' => 'ResearchOrganization',
    'name' => 'SEO Academy',
];

if ($siteUrl !== null) {
    $organization['url'] = $siteUrl;
}
?>
<!doctype html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="<?= escapeHtml(SITE_DESCRIPTION) ?>">
    <meta name="theme-color" content="#070809">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:title" content="<?= escapeHtml(SITE_TITLE) ?>">
    <meta property="og:description" content="<?= escapeHtml(SITE_DESCRIPTION) ?>">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="<?= escapeHtml(SITE_TITLE) ?>">
    <meta name="twitter:description" content="<?= escapeHtml(SITE_DESCRIPTION) ?>">
    <?php if ($siteUrl !== null): ?>
        <link rel="canonical" href="<?= escapeHtml($siteUrl) ?>">
        <meta property="og:url" content="<?= escapeHtml($siteUrl) ?>">
    <?php endif; ?>
    <title><?= escapeHtml(SITE_TITLE) ?></title>
    <link rel="icon" href="favicon.svg" type="image/svg+xml">
    <link rel="preload" as="image" href="images/background.webp" type="image/webp" fetchpriority="high">
    <link rel="stylesheet" href="styles.css">
    <script type="application/ld+json"><?= json_encode($organization, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
</head>
<body>
    <header class="site-header">
        <div class="site-header__inner">
            <a class="brand" href="#institucional" aria-label="SEO Academy — ir para o início">
                <picture class="brand__image">
                    <source srcset="images/logo.webp" type="image/webp">
                    <img src="images/logo.png" width="2022" height="778" alt="SEO Academy">
                </picture>
            </a>
            <nav class="site-nav" aria-label="Navegação principal">
                <a href="#institucional">Institucional</a>
                <a href="<?= escapeHtml(WHATSAPP_URL) ?>" target="_blank" rel="noopener noreferrer" aria-label="Falar com a SEO Academy pelo WhatsApp">Contato</a>
            </nav>
        </div>
    </header>

    <main>
        <section class="hero" id="institucional" aria-labelledby="hero-title">
            <div class="hero__visual" aria-hidden="true"></div>
            <div class="hero__content">
                <p class="eyebrow">CENTRO PRIVADO DE PESQUISA E INOVAÇÃO EM BUSCA</p>
                <h1 id="hero-title"><span class="hero-title__line">Investigamos hoje</span><span class="hero-title__line">o que definirá a</span><span class="hero-title__line">busca amanhã.</span></h1>
                <p class="hero__lead">Pesquisa proprietária em SEO, mecanismos de busca e inteligência artificial.</p>
                <p class="hero__note">Algumas descobertas são compartilhadas. A maior parte orienta decisões.</p>
            </div>
            <aside class="hero__editorial" aria-hidden="true">
                <ul class="hero__editorial-list">
                    <li>BUSCA</li>
                    <li>DADOS</li>
                    <li>SISTEMAS</li>
                    <li>INTELIGÊNCIA</li>
                    <li>DECISÕES</li>
                </ul>
                <p>CONHECIMENTO<br>EM PROFUNDIDADE<br>PROVOCA<br>MELHORES DECISÕES.</p>
            </aside>
            <div class="hero__emblem" aria-hidden="true">
                <img src="images/logo.webp" alt="">
            </div>
        </section>

        <section class="newsletter" id="notas-do-laboratorio" aria-labelledby="newsletter-title">
            <div class="newsletter__inner">
                <span class="newsletter__rule" aria-hidden="true"></span>
                <div class="newsletter__copy">
                    <h2 id="newsletter-title">Notas do laboratório</h2>
                    <p>Receba análises e descobertas selecionadas pela SEO Academy.</p>
                </div>

                <form class="newsletter__form" action="#notas-do-laboratorio" method="post" novalidate data-newsletter-form>
                    <input type="hidden" name="form_token" value="<?= escapeHtml($formToken) ?>">
                    <label class="sr-only" for="newsletter-email">Seu melhor e-mail</label>
                    <div class="newsletter__controls">
                        <div class="newsletter__field">
                            <svg class="newsletter__envelope" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.75 6.75h16.5v10.5H3.75zM4.5 7.5 12 13l7.5-5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35"/></svg>
                            <input
                                id="newsletter-email"
                                name="email"
                                type="email"
                                inputmode="email"
                                autocomplete="email"
                                placeholder="Seu melhor e-mail"
                                value="<?= escapeHtml($email) ?>"
                                aria-describedby="newsletter-status"
                                <?= $emailInvalid ? 'aria-invalid="true"' : '' ?>
                                required
                            >
                        </div>
                        <button type="submit" data-submit-label="Solicitar acesso">Solicitar acesso <span aria-hidden="true">→</span></button>
                    </div>
                    <p
                        class="newsletter__status<?= $formStatus !== null ? ' newsletter__status--' . escapeHtml($formStatus['type']) : '' ?>"
                        id="newsletter-status"
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                    ><?php if ($formStatus !== null): ?><?= escapeHtml($formStatus['message']) ?><?php if ($formStatus['type'] === 'error'): ?> <a href="<?= escapeHtml(WHATSAPP_URL) ?>" target="_blank" rel="noopener noreferrer" aria-label="Falar com a SEO Academy pelo WhatsApp">Falar pelo WhatsApp.</a><?php endif; ?><?php endif; ?></p>
                </form>
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <div class="site-footer__inner">
            <p>SEO Academy — Centro privado de pesquisa.</p>
            <p>São Paulo, Brasil</p>
        </div>
    </footer>

    <script src="app.js" defer></script>
</body>
</html>
