// Onde estão os arquivos para baixar: "seu-usuario/seu-repositorio" do GitHub.
// Vazio = os botões mostram "Em breve".
const REPO = "livia1410violi2004-stack/lilys-world";

const link = (arquivo) => (REPO ? `https://github.com/${REPO}/releases/latest/download/${arquivo}` : "");
window.DOWNLOADS = {
  pc: { url: link("LilysWorld-PC.zip"), tamanho: "37 MB" },
  apk: { url: link("LilysWorld.apk"), tamanho: "51 MB" },
};