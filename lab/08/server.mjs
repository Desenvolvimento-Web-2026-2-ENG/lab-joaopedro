import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const PORT = 3000;
// Diretório público onde os arquivos estáticos estão localizados
const PUBLIC_DIR = path.resolve(import.meta.dirname, 'public');

// Mapeamento de extensões para MIME types
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  // Log estruturado no terminal para cada requisição finalizada
  res.on('finish', () => {
    const timestamp = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    console.log(`[${timestamp}] ${req.method} ${req.url} -> ${res.statusCode}`);
  });

  try {
    // 1. Extrair o caminho da URL (ignorando query strings, ex: /css/style.css?v=2)
    const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    // Preserva o caminho bruto (sem query string) antes da normalização do WHATWG URL
    // para que tentativas de Path Traversal (ex.: curl --path-as-is /../server.mjs)
    // sejam detectadas e bloqueadas com 403 Forbidden.
    const rawTarget = req.url?.startsWith('/')
      ? decodeURIComponent(req.url.split(/[?#]/)[0])
      : pathname;

    // TODO 1: Se o pathname for '/', mapear para '/index.html'.
    // Caso contrário, usar o próprio pathname.
    const requestedPath = pathname === '/' && rawTarget === '/' ? '/index.html' : rawTarget;

    // TODO 2: Resolver o caminho absoluto do arquivo dentro de PUBLIC_DIR.
    const filePath = path.resolve(PUBLIC_DIR, `.${requestedPath}`);

    // TODO 3 (Segurança - Path Traversal):
    // Verificar se filePath começa com PUBLIC_DIR (garantindo fronteira de diretório).
    const isInsidePublicDir =
      filePath === PUBLIC_DIR || filePath.startsWith(`${PUBLIC_DIR}${path.sep}`);

    if (!isInsidePublicDir) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('403 - Acesso negado.');
    }

    // TODO 4: Identificar a extensão do arquivo com path.extname(filePath)
    // e buscar o MIME type correspondente em MIME_TYPES (fallback: 'application/octet-stream').
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // TODO 5: Ler o arquivo de forma assíncrona com await fs.readFile(filePath)
    // e enviar a resposta com status 200 e o cabeçalho Content-Type adequado.
    const content = await fs.readFile(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    return res.end(content);
  } catch (err) {
    if (err instanceof URIError) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('400 - Requisição inválida.');
    }

    // TODO 6: Se err.code === 'ENOENT' (arquivo não encontrado):
    // Ler 'public/404.html' e enviar com status 404 e Content-Type 'text/html; charset=utf-8'.
    if (err.code === 'ENOENT' || err.code === 'EISDIR') {
      try {
        const notFoundPath = path.join(PUBLIC_DIR, '404.html');
        const notFoundContent = await fs.readFile(notFoundPath);
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(notFoundContent);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('404 - Recurso não encontrado.');
      }
    }

    // Erro interno inesperado
    console.error('Erro no servidor:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('500 - Erro interno no servidor.');
  }
});

server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});

