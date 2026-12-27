"use strict";
const $ = (s) => document.querySelector(s);
let senha = ""; // fica só na memória desta aba

async function pedir(dados) {
  const r = await fetch("/api/moderar", { method: dados ? "POST" : "GET", headers: { Authorization: "Bearer " + senha, "Content-Type": "application/json" }, body: dados && JSON.stringify(dados) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.erro);
  return j;
}
function item(r, pendente) {
  const li = document.createElement("li"), img = new Image(), d = document.createElement("div"), b = document.createElement("b"), p = document.createElement("p"), linha = document.createElement("div");
  img.src = `/img/${r.boneca}.png`;
  img.alt = "";
  b.textContent = r.nome + (r.tipo === "mundo" ? ` ~ mundo: ${r.extra.mundo}` : "") + (r.denuncias ? ` (${r.denuncias} denúncias)` : "");
  p.textContent = r.texto;
  linha.className = "linha";
  const acao = (texto, faz, classe) => {
    const x = document.createElement("button");
    x.className = "botao " + classe;
    x.textContent = texto;
    x.onclick = async () => {
      if (faz === "apagar" && !confirm("Apagar para sempre?")) return;
      try { await pedir({ id: r.id, acao: faz }); await mostrar(); } catch (e) { alert(e.message); }
    };
    linha.append(x);
  };
  if (pendente) acao("Publicar", "aprovar", "");
  acao("Apagar", "apagar", "claro");
  d.append(b, p, linha);
  li.append(img, d);
  return li;
}
async function mostrar() {
  const { pendentes, publicados } = await pedir();
  for (const [id, lista] of [["#pendentes", pendentes], ["#publicados", publicados]]) {
    const vazio = document.createElement("li");
    vazio.className = "vazio";
    vazio.textContent = "Nada por aqui.";
    $(id).replaceChildren(...(lista.length ? lista.map((r) => item(r, id === "#pendentes")) : [vazio]));
  }
}
$("#entrar").onsubmit = async (e) => {
  e.preventDefault();
  senha = e.target.senha.value;
  try {
    await mostrar();
    e.target.hidden = true;
    $("#dentro").hidden = false;
  } catch (erro) {
    $(".aviso").textContent = erro.message;
  }
};
