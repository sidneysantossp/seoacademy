# SEO Academy — Cloudflare

O site é publicado como uma landing page HTML/CSS/JavaScript no Cloudflare Pages. O arquivo `_worker.js` usa o modo avançado do Pages para processar o formulário de acesso à newsletter e encaminhar os pedidos para um endpoint HTTPS configurado no ambiente.

## Configuração

- Projeto Cloudflare Pages: `seoacademy`
- Diretório de saída: raiz do repositório
- Comando de build: vazio (site sem etapa de compilação)
- Worker: `_worker.js`
- Variável obrigatória em **Settings → Variables and Secrets** (Production e Preview): `NEWSLETTER_ENDPOINT`

`NEWSLETTER_ENDPOINT` deve conter a URL HTTPS que recebe um POST `application/x-www-form-urlencoded` com o campo `email`. Configure-a como segredo no Cloudflare; não coloque o valor no Git.

A URL canônica do site está definida como `https://seoacademy.com.br` no HTML e no JSON-LD.
