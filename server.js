// server.js
// Pequeno servidor Express para servir os arquivos estáticos em /public.
// Agora com redirecionamento 301 para forçar a versão com www (https://www.fourautopecas.com.br).
// Uso: npm install && npm start
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Forçar redirect para www.fourautopecas.com.br
// Observação: não redireciona localhost (útil para desenvolvimento)
app.use((req, res, next) => {
  const host = req.headers.host; // ex: "fourautopecas.com" ou "localhost:3000"
  if (!host) return next();

  // Não tocar em localhost/127.0.0.1 - só redirecionar requests reais para o domínio escolhido
  if (host.includes('localhost') || host.includes('127.0.0.1')) {
    return next();
  }

  // Se o host for exatamente "fourautopecas.com" (ou vier com porta), redireciona para www
  // Também cobre variações com porta: "fourautopecas.com:3000"
  const hostWithoutPort = host.split(':')[0];
  if (hostWithoutPort === 'fourautopecas.com') {
    const target = `https://www.fourautopecas.com.br${req.originalUrl}`;
    return res.redirect(301, target);
  }

  next();
});

// Servir arquivos estáticos (HTML, CSS, JS, imagens)
app.use(express.static(path.join(__dirname, 'public')));

// Fallback: servir index.html para rotas desconhecidas (opcional)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});