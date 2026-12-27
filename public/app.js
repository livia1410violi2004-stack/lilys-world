"use strict";
const $ = (s, e = document) => e.querySelector(s);
const BONECAS = { lily: "Lily", menina: "Menina do gorrinho", bia: "Bia", duda: "Duda", sofia: "Sofia", cadu: "Cadu", leo: "Leo", malu: "Malu", yumi: "Yumi", nina: "Nina", tati: "Tati", gabi: "Gabi", theo: "Théo", iris: "Íris", dalia: "Vó Dália" };
const HUMORES = ["feliz", "apaixonada", "sonolenta", "dançante", "pensativa"];
const FUNDOS = [["Pôr do sol", "#a884f2", "#ff9fdc"], ["Manhã", "#8fd3ff", "#fff3c4"], ["Menta", "#8fe0c2", "#e9f7b8"], ["Noite", "#33246b", "#a56fd0"], ["Pêssego", "#ff9f9f", "#ffe3a8"]];

const guardar = {
  ler(chave, padrao) { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } },
  por(chave, valor) { try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch { return false; } },
};
function avisar(form, texto, erro = false) {
  const p = $(".aviso", form);
  p.textContent = texto;
  p.classList.toggle("erro", erro);
}
async function pedir(rota, dados) {
  let r;
  try {
    r = await fetch(rota, dados ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) } : undefined);
  } catch {
    throw new Error("Não consegui falar com o site. Confira a internet e tente de novo.");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || "Algo deu errado. Tente de novo!");
  return j;
}
const quando = (d) => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });

// ---------- topo ----------
const relogio = () => ($("#relogio").textContent = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
relogio();
setInterval(relogio, 15000);
for (const id of ["pc", "apk"]) {
  const a = $("#baixar-" + id), d = window.DOWNLOADS?.[id];
  if (d?.url) {
    a.href = d.url;
    if (d.tamanho) a.textContent += ` (${d.tamanho})`;
  } else {
    a.textContent = "Em breve";
    a.setAttribute("aria-disabled", "true");
  }
}

// ---------- escolhas dos formulários ----------
for (const s of document.querySelectorAll(".humores")) for (const h of HUMORES) s.add(new Option(h, h));
function opcoes(campo, nome, itens, desenhar) {
  const caixa = document.createElement("div");
  caixa.className = "opcoes";
  itens.forEach(([valor, titulo], i) => {
    const l = document.createElement("label"), e = document.createElement("input"), s = document.createElement("span");
    Object.assign(e, { type: "radio", name: nome, value: valor, checked: i === 0 });
    e.setAttribute("aria-label", titulo);
    l.title = titulo;
    desenhar(s, valor);
    l.append(e, s);
    caixa.append(l);
  });
  campo.append(caixa);
}
for (const f of document.querySelectorAll(".bonecas")) {
  opcoes(f, "boneca", Object.entries(BONECAS), (s, v) => {
    const i = new Image();
    i.src = `/img/${v}.png`;
    i.alt = "";
    s.append(i);
  });
}
opcoes($(".fundos"), "fundo", FUNDOS.map((f, i) => [i, f[0]]), (s, i) => (s.style.background = `linear-gradient(${FUNDOS[i][1]}, ${FUNDOS[i][2]})`));

// ---------- diário da Lily ----------
const PAGINAS = [
  ["Dia 1", "assustada, mas curiosa", "Querido diário,\nHoje eu caí dentro de um computador. Eu juro.\nDo outro lado tem uma cidade em cima de vitórias-régias, e um patinho que não sai do meu pé. Ele tem um laço rosa. O nome dele é Quindim.\nMinha mãe acha que eu só estou cansada da mudança."],
  ["Dia 3", "com cheiro de baunilha", "Conheci a Nina no Café Bulinha. Ela derrubou uma bandeja e eu peguei dois bolinhos no ar!\nEla disse que eu tenho reflexo de goleira. Eu nunca fui boa em nada com bola, então anotei aqui para lembrar."],
  ["Dia 6", "pensativa", "Sabe a flor da lagoa que estava apagada? Ela piscou hoje, logo depois que eu conversei com a Bia.\nA gente nem fez nada demais. Eu só fiquei ali e escutei.\nSerá que é assim que as luzes acendem?"],
  ["Dia 10", "dançante", "A Íris da boutique disse que esquisito é só um nome bobo para raro.\nSaí de lá com meia rosa num pé e verde no outro. A Bia aprovou. O Quindim tentou comer a verde."],
  ["Dia 14", "com o coração quentinho", "Faz duas semanas que cheguei. Contei os amigos na agenda do celular e precisei de duas mãos.\nHoje, sem querer, chamei este lugar de casa.\nBoa noite, diário. A janela está aberta e dá para ver a luz do farol."],
];
let pagina = 0;
function virar(n) {
  pagina = Math.min(PAGINAS.length - 1, Math.max(0, n));
  const [dia, humor, texto] = PAGINAS[pagina];
  const h = document.createElement("h4"), m = document.createElement("p"), p = document.createElement("p");
  h.textContent = dia;
  m.textContent = "Humor: " + humor;
  p.textContent = texto;
  $("#pagina").replaceChildren(h, m, p);
  $("#pagina-antes").disabled = pagina === 0;
  $("#pagina-depois").disabled = pagina === PAGINAS.length - 1;
}
$("#pagina-antes").onclick = () => virar(pagina - 1);
$("#pagina-depois").onclick = () => virar(pagina + 1);
virar(0);

// ---------- meu diário (só neste navegador) ----------
function mostrarDiario() {
  const lista = guardar.ler("lily_diario", []);
  $("#paginas").replaceChildren(...lista.map((d, i) => {
    const li = document.createElement("li"), b = document.createElement("b"), p = document.createElement("p"), x = document.createElement("button");
    b.textContent = `${quando(d.dia)} ~ ${d.humor}`;
    p.textContent = d.texto;
    x.textContent = "Arrancar página";
    x.onclick = () => {
      if (!confirm("Arrancar esta página? Não dá para desfazer.")) return;
      lista.splice(i, 1);
      guardar.por("lily_diario", lista);
      mostrarDiario();
    };
    li.append(b, p, x);
    return li;
  }));
}
$("#meu-diario").onsubmit = (e) => {
  e.preventDefault();
  const f = e.target;
  const ok = guardar.por("lily_diario", [{ dia: Date.now(), humor: f.humor.value, texto: f.texto.value.trim() }, ...guardar.ler("lily_diario", [])]);
  if (!ok) return alert("Este navegador não deixou guardar. Você está numa aba anônima?");
  f.texto.value = "";
  mostrarDiario();
};
mostrarDiario();

// ---------- cartão de mundo ----------
const imagens = {};
const imagem = (src) => (imagens[src] ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
function margarida(c, x, y, r, cor, meio) {
  c.save();
  c.translate(x, y);
  c.fillStyle = cor;
  for (let i = 0; i < 9; i++) { c.rotate((Math.PI * 2) / 9); c.beginPath(); c.ellipse(0, -r * 0.6, r * 0.17, r * 0.4, 0, 0, 7); c.fill(); }
  c.fillStyle = meio;
  c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fill();
  c.restore();
}
function quebrar(c, texto, largura) {
  const linhas = [""];
  for (const p of texto.split(" ")) {
    const t = (linhas.at(-1) + " " + p).trim();
    if (c.measureText(t).width > largura && linhas.at(-1)) linhas.push(p); else linhas[linhas.length - 1] = t;
  }
  return linhas;
}
async function desenhar(m, tela = document.createElement("canvas")) {
  const [boneca, pato] = await Promise.all([imagem(`/img/${m.boneca}.png`), imagem("/img/quindim.png")]);
  tela.width = tela.height = 900;
  const c = tela.getContext("2d"), [, alto, baixo] = FUNDOS[m.fundo] ?? FUNDOS[0];
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, alto); g.addColorStop(1, baixo);
  c.fillStyle = g;
  c.fillRect(0, 0, 900, 900);
  for (let i = 0; i < 16; i++) margarida(c, (i * 263) % 900, (i * 149) % 620, 22 + (i % 3) * 10, "#ffffff55", "#ffffff88");
  c.fillStyle = "#4f9f8d"; c.beginPath(); c.ellipse(450, 752, 330, 52, 0, 0, 7); c.fill();
  c.fillStyle = "#a5e6bd"; c.beginPath(); c.ellipse(450, 738, 330, 50, 0, 0, 7); c.fill();
  if (boneca) c.drawImage(boneca, 285, 262, 330, 495);
  if (pato) c.drawImage(pato, 612, 600, 160, 160);
  c.textAlign = "center"; c.lineJoin = "round";
  let px = 116;
  do { c.font = `bold ${px}px "Trebuchet MS", Verdana, sans-serif`; px -= 4; } while (c.measureText(m.mundo).width > 800);
  c.lineWidth = 34; c.strokeStyle = "#4a3557"; c.strokeText(m.mundo, 456, 172);
  c.lineWidth = 26; c.strokeStyle = "#fff"; c.strokeText(m.mundo, 450, 164);
  c.fillStyle = "#ff6fb7"; c.fillText(m.mundo, 450, 164);
  c.fillStyle = "#fffafd"; c.fillRect(0, 786, 900, 114);
  c.fillStyle = "#4a3557"; c.fillRect(0, 782, 900, 5);
  c.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  const linhas = quebrar(c, m.texto, 610).slice(0, 2);
  linhas.forEach((l, i) => c.fillText(l, 450, (linhas.length > 1 ? 822 : 834) + i * 34));
  c.font = '24px "Trebuchet MS", Verdana, sans-serif';
  c.fillText("mundo de " + m.nome, 450, 886);
  margarida(c, 70, 800, 70, "#ff5fa8", "#8a68dd");
  margarida(c, 838, 806, 58, "#8a68dd", "#ff5fa8");
  tela.setAttribute("role", "img");
  tela.setAttribute("aria-label", `${m.mundo}, mundo de ${m.nome}: ${m.texto}`);
  return tela;
}

const criar = $("#criar");
const texto = (v, max, padrao) => (String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max) || padrao);
const arrumar = (m) => ({ mundo: texto(m.mundo, 18, "Lily's World"), nome: texto(m.nome, 16, "alguém especial"), texto: texto(m.texto, 70, "Um mundo cheio de flores."), boneca: Object.hasOwn(BONECAS, m.boneca) ? m.boneca : "lily", fundo: FUNDOS[m.fundo] ? Number(m.fundo) : 0 });
const atual = () => arrumar(Object.fromEntries(new FormData(criar)));
const embrulhar = (m) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([m.mundo, m.nome, m.texto, m.boneca, m.fundo])))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function desembrulhar(s) {
  try {
    const l = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    return Array.isArray(l) ? arrumar({ mundo: l[0], nome: l[1], texto: l[2], boneca: l[3], fundo: l[4] }) : null;
  } catch { return null; }
}
const telaPrevia = document.createElement("canvas");
$("#previa").append(telaPrevia);
let vez = 0;
async function previa() {
  const minha = ++vez, t = await desenhar(atual());
  if (minha !== vez) return;
  telaPrevia.width = telaPrevia.height = 900;
  telaPrevia.getContext("2d").drawImage(t, 0, 0);
  telaPrevia.setAttribute("role", "img");
  telaPrevia.setAttribute("aria-label", t.getAttribute("aria-label"));
}
criar.oninput = previa;
$('[data-faz="link"]').onclick = async () => {
  if (!criar.reportValidity()) return;
  const m = atual(), url = `${location.origin}/#mundo=${embrulhar(m)}`;
  if (navigator.share && matchMedia("(pointer:coarse)").matches) {
    try { return await navigator.share({ title: m.mundo, text: `Vem conhecer o meu mundo: ${m.mundo}!`, url }); } catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(url); avisar(criar, "Link copiado! Agora é só colar para as amigas."); } catch { prompt("Copie o link do seu mundo:", url); }
};
$('[data-faz="figurinha"]').onclick = async () => {
  if (!criar.reportValidity()) return;
  const t = await desenhar(atual());
  t.toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "meu-mundo.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    avisar(criar, "Figurinha salva!");
  });
};

/** Link de um mundo (#mundo=...) ou nome vindo do jogo (#criar=...). */
async function abrirLink() {
  const [tipo, valor] = location.hash.slice(1).split("=");
  if (tipo === "mundo" && valor) {
    const m = desembrulhar(valor);
    if (!m) return;
    $("#aberto-cartao").replaceChildren(await desenhar(m));
    $("#aberto-texto").textContent = `${m.nome} abriu a porta de ${m.mundo} para você.`;
    $("#aberto").hidden = false;
    $("#aberto").scrollIntoView();
  } else if (tipo === "criar" && valor) {
    try { criar.mundo.value = decodeURIComponent(valor).slice(0, 18); } catch { return; }
    $("#mundos").scrollIntoView();
    criar.nome.focus({ preventScroll: true });
    previa();
  }
}
addEventListener("hashchange", abrirLink);

// ---------- mural e galeria ----------
async function denunciar(id, botao) {
  if (!confirm("Avisar que este recado não é legal?")) return;
  try { await pedir("/api/denunciar", { id }); botao.textContent = "Obrigada por avisar!"; botao.disabled = true; } catch (e) { botao.textContent = e.message; }
}
async function carregar(tipo) {
  const onde = $("#lista-" + tipo);
  const recadinho = (t) => { const e = document.createElement(tipo === "mundo" ? "p" : "li"); e.className = "vazio"; e.textContent = t; onde.replaceChildren(e); };
  try {
    const { itens } = await pedir("/api/mural?tipo=" + tipo);
    if (!itens.length) return recadinho(tipo === "mundo" ? "Nenhum mundo por aqui ainda. O seu pode ser o primeiro!" : "O mural está novinho. Deixe o primeiro recado!");
    onde.replaceChildren(...await Promise.all(itens.map(async (r) => {
      if (tipo === "mundo") {
        const d = document.createElement("div"), cartao = document.createElement("div"), b = document.createElement("button");
        cartao.className = "cartao";
        cartao.append(await desenhar(arrumar({ ...r, ...r.extra })));
        b.className = "denunciar";
        b.textContent = "Denunciar";
        b.onclick = () => denunciar(r.id, b);
        d.append(cartao, b);
        return d;
      }
      const li = $("#modelo-recado").content.cloneNode(true).firstElementChild;
      $("img", li).src = `/img/${Object.hasOwn(BONECAS, r.boneca) ? r.boneca : "lily"}.png`;
      $("b", li).textContent = r.nome;
      $(".miudo", li).textContent = `${quando(r.criado)} ~ ${r.extra.humor ?? "feliz"}`;
      $("p", li).textContent = r.texto;
      $(".denunciar", li).onclick = (e) => denunciar(r.id, e.target);
      return li;
    })));
  } catch (e) {
    recadinho(e.message);
  }
}
async function enviar(form, dados, pronto) {
  const b = $('[type="submit"], button:not([type])', form);
  b.disabled = true;
  avisar(form, "Enviando...");
  try { await pedir("/api/mural", dados); avisar(form, pronto); return true; } catch (e) { avisar(form, e.message, true); return false; } finally { b.disabled = false; }
}
$("#recado").onsubmit = async (e) => {
  e.preventDefault();
  if (await enviar(e.target, Object.fromEntries(new FormData(e.target)), "Recebido! Seu recado aparece depois de ser lido.")) e.target.texto.value = "";
};
criar.onsubmit = (e) => {
  e.preventDefault();
  enviar(criar, { ...atual(), site: criar.site.value, tipo: "mundo" }, "Recebido! Seu mundo entra na galeria depois de ser visto.");
};

async function visita() {
  try {
    let n = sessionStorage.getItem("lily_visita");
    if (!n) { n = (await pedir("/api/visita", {})).total; sessionStorage.setItem("lily_visita", n); }
    $("#visitas").textContent = String(n).padStart(6, "0");
  } catch { /* o contador é só enfeite */ }
}
previa();
abrirLink();
carregar("recado");
carregar("mundo");
visita();
