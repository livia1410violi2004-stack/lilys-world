// Site do Lily's World: páginas, jogo e mural. Para testar no PC: node server.mjs
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { abrirBanco } from "./banco.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(AQUI, "public");
const PORTA = Number(process.env.PORT || 8070);
const NO_RENDER = Boolean(process.env.RENDER);
const SENHA = process.env.SENHA_MURAL || "";
const BONECAS = ["lily", "menina", "bia", "duda", "sofia", "cadu", "leo", "malu", "yumi", "nina", "tati", "gabi", "theo", "iris", "dalia"];
const HUMORES = ["feliz", "apaixonada", "sonolenta", "dançante", "pensativa"];
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".wasm": "application/wasm",
  ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".pck": "application/octet-stream",
};
const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

class Erro extends Error {
  constructor(status, texto) { super(texto); this.status = status; }
}

// ---------- banco: se ele falhar, só o mural fecha; as páginas e o jogo continuam ----------
let abrindo = null;
let esperar = 0;
async function mural() {
  if (!abrindo && Date.now() >= esperar) {
    abrindo = abrirBanco(process.env.PASTA_DADOS || path.join(AQUI, "dados"), NO_RENDER);
    abrindo.then(() => console.log("mural: aberto"), (e) => {
      console.error("mural: fechado,", e.code || e.name); // sem a mensagem, que pode trazer o endereço secreto
      abrindo = null;
      esperar = Date.now() + 20000;
    });
  }
  try {
    if (abrindo) return await abrindo;
  } catch { /* cai no aviso abaixo */ }
  throw new Erro(503, "O mural está fechado para arrumação. Volte daqui a pouquinho!");
}

// ---------- limites: só na memória, e o endereço da visita nunca é guardado ----------
const usos = new Map();
const sal = String(Math.random());
function limite(req, acao, max, minutos) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",")[0].trim();
  const chave = createHash("sha256").update(sal + acao + ip).digest("hex");
  const agora = Date.now();
  if (usos.size > 5000) for (const [k, v] of usos) if (v.fim < agora) usos.delete(k);
  let u = usos.get(chave);
  if (!u || u.fim < agora) usos.set(chave, (u = { n: 0, fim: agora + minutos * 60000 }));
  if (++u.n > max) throw new Erro(429, "Calma, calma! Espere um pouquinho e tente de novo.");
}

// ---------- validação ----------
const limpar = (v, max) => String(v ?? "").normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === "\u200d" ? c : " ")).replace(/\s+/g, " ").trim().slice(0, max);
/** Dados pessoais e links não entram no mural. */
function semDados(texto) {
  if (/https?:|www\.|\b[\w-]+\.(com|net|org|br|gg|me|io|ly)\b/i.test(texto)) throw new Erro(400, "Links não entram no mural. Conte com as suas palavras!");
  if (/@/.test(texto) || /(?:\d[\s().-]*){8,}/.test(texto)) throw new Erro(400, "Opa! Não coloque telefone, e-mail nem @ de rede social. Proteja seus dados!");
}
function validar(d) {
  if (d.site) throw new Erro(400, "Não foi dessa vez."); // campo invisível: só robô preenche
  const nome = limpar(d.nome, 16);
  const texto = limpar(d.texto, 200);
  const boneca = BONECAS.includes(d.boneca) ? d.boneca : "lily";
  if (nome.length < 2) throw new Erro(400, "Escolha um apelido com pelo menos 2 letras.");
  if (texto.length < 2) throw new Erro(400, "Escreva alguma coisinha antes de enviar!");
  const r = { tipo: "recado", nome, texto, boneca, extra: {} };
  if (d.tipo === "mundo") {
    r.tipo = "mundo";
    r.extra = { mundo: limpar(d.mundo, 18) || "Lily's World", fundo: Math.min(4, Math.max(0, Math.trunc(Number(d.fundo) || 0))) };
  } else {
    r.extra = { humor: HUMORES.includes(d.humor) ? d.humor : "feliz" };
  }
  semDados([nome, texto, r.extra.mundo ?? ""].join(" | "));
  return r;
}

async function corpo(req) {
  if (!/^application\/json/.test(req.headers["content-type"] || "")) throw new Erro(415, "Formato inválido.");
  let tudo = "";
  for await (const p of req) {
    tudo += p;
    if (tudo.length > 4000) throw new Erro(413, "Recado grande demais.");
  }
  try {
    const d = JSON.parse(tudo);
    if (d && typeof d === "object") return d;
  } catch { /* cai no erro abaixo */ }
  throw new Erro(400, "Formato inválido.");
}

function soDona(req) {
  limite(req, "senha", 60, 10);
  if (SENHA.length < 8) throw new Erro(503, "Defina a SENHA_MURAL (8 letras ou mais) nas configurações do Render.");
  const h = (s) => createHash("sha256").update(s).digest();
  const veio = String(req.headers.authorization || "").replace(/^Bearer /, "");
  if (!timingSafeEqual(h(veio), h(SENHA))) throw new Erro(401, "Senha errada.");
}

// ---------- API ----------
async function api(req, res, url) {
  const rota = `${req.method} ${url.pathname}`;
  const enviar = (dados, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(JSON.stringify(dados));
  };
  switch (rota) {
    case "GET /api/saude":
      return enviar({ ok: true });
    case "GET /api/mural":
      return enviar({ itens: await (await mural()).publicos(url.searchParams.get("tipo") === "mundo" ? "mundo" : "recado") });
    case "POST /api/mural": {
      const r = validar(await corpo(req));
      limite(req, "recado", 5, 30);
      if ((await (await mural()).pendentes()).length >= 300) throw new Erro(503, "O mural está cheinho! Volte mais tarde.");
      await (await mural()).criar(r);
      return enviar({ ok: true }, 201);
    }
    case "POST /api/denunciar": {
      const { id } = await corpo(req);
      limite(req, "denuncia", 10, 60);
      limite(req, "denuncia" + Number(id), 1, 1440);
      await (await mural()).denunciar(Number(id) || 0);
      return enviar({ ok: true });
    }
    case "POST /api/visita":
      limite(req, "visita", 20, 60);
      return enviar({ total: await (await mural()).visitar() });
    case "GET /api/moderar":
      soDona(req);
      return enviar({ pendentes: await (await mural()).pendentes(), publicados: [...await (await mural()).publicos("recado"), ...await (await mural()).publicos("mundo")] });
    case "POST /api/moderar": {
      soDona(req);
      const { id, acao } = await corpo(req);
      if (acao === "aprovar") await (await mural()).aprovar(Number(id) || 0);
      else if (acao === "apagar") await (await mural()).apagar(Number(id) || 0);
      else throw new Erro(400, "Ação desconhecida.");
      return enviar({ ok: true });
    }
  }
  throw new Erro(404, "Não encontrado.");
}

// ---------- arquivos ----------
async function arquivo(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") throw new Erro(405, "Método não permitido.");
  let nome = decodeURIComponent(url.pathname);
  if (nome === "/jogar") {
    res.writeHead(301, { Location: "/jogar/" }).end();
    return;
  }
  if (nome.endsWith("/")) nome += "index.html";
  const alvo = path.join(RAIZ, nome);
  if (nome.includes("\0") || !alvo.startsWith(RAIZ + path.sep)) throw new Erro(403, "Não pode.");
  const jogo = nome.startsWith("/jogar/");
  const cab = {
    "Content-Type": TIPOS[path.extname(alvo)] || "application/octet-stream", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin",
    // o jogo troca de versão com o mesmo nome de arquivo, então o navegador sempre confere
    "Cache-Control": nome.startsWith("/img/") ? "public, max-age=86400" : "no-cache",
  };
  if (!jogo) cab["Content-Security-Policy"] = CSP;
  let dados;
  try {
    dados = await fs.readFile(alvo);
  } catch {
    // o wasm vai compactado: 4x menor
    if (!/\bgzip\b/.test(req.headers["accept-encoding"] || "")) throw new Erro(404, "Página não encontrada.");
    dados = await fs.readFile(alvo + ".gz").catch(() => { throw new Erro(404, "Página não encontrada."); });
    cab["Content-Encoding"] = "gzip";
  }
  const etag = `"${createHash("sha1").update(dados).digest("base64url")}"`;
  cab.ETag = etag;
  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, cab).end();
    return;
  }
  cab["Content-Length"] = dados.length;
  res.writeHead(200, cab).end(req.method === "HEAD" ? undefined : dados);
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://site");
    await (url.pathname.startsWith("/api/") ? api(req, res, url) : arquivo(req, res, url));
  } catch (e) {
    const status = e instanceof Erro ? e.status : e instanceof URIError || e instanceof TypeError ? 400 : 500;
    if (status >= 500 && !(e instanceof Erro)) console.error(e);
    if (res.headersSent) return res.destroy();
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ erro: e instanceof Erro ? e.message : "Algo deu errado. Tente de novo!" }));
  }
}).listen(PORTA, NO_RENDER ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`Site em http://localhost:${PORTA}`);
  mural().catch(() => {});
});
