```markdown
# Four Autopeças — Site (HTML + Tailwind + Node.js)

Projeto simples para o site da Four Autopeças conforme especificações.

Como rodar:
1. Instale dependências:
   npm install
2. Rode o servidor:
   npm start
3. Acesse:
   http://localhost:3000

Observações:
- As páginas carregam header e footer via partials (`/partials/header.html`, `/partials/footer.html`).
- Substitua os placeholders:
  - Domínio nas tags `<link rel="canonical">` (ex.: https://www.fourautopecas.com.br).
  - Número do WhatsApp no arquivo `public/js/main.js` (const WHATSAPP_NUMBER).
  - Imagens em `public/images/` (logo.png, banner.jpg, product-*.jpg, etc).
- Tailwind está sendo usado via CDN (ideal para protótipo). Para produção sugiro gerar CSS com o Tailwind CLI/PostCSS para reduzir tamanho.

Arquivos principais:
- public/index.html (Home)
- public/products.html (Produtos)
- public/services.html (Serviços)
- public/partials/header.html (Header reutilizável)
- public/partials/footer.html (Footer reutilizável)
- public/css/styles.css (estilos adicionais)
- public/js/main.js (scripts: carga de partials, filtros, animações)
- public/sitemap.xml
- public/robots.txt
```