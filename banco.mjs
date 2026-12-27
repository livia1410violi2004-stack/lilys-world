// Onde o mural fica guardado. Com DATABASE_URL usa Postgres; sem ela, um arquivo (só para testar no PC,
// porque no plano grátis do Render os arquivos somem quando o site dorme).
import fs from "node:fs/promises";
import path from "node:path";

const DENUNCIAS = 3; // com esse tanto de denúncias, o recado volta para a fila

export async function abrirBanco(pasta) {
  return process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : arquivo(pasta);
}

async function postgres(endereco) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: endereco, max: 4 });
  pool.on("error", (e) => console.error("banco:", e.message));
  await pool.query(`create table if not exists mural (
    id bigint generated always as identity primary key, tipo text not null, nome text not null, texto text not null, boneca text not null,
    extra jsonb not null default '{}', aprovado boolean not null default false, denuncias int not null default 0, criado timestamptz not null default now());
    create table if not exists contador (nome text primary key, total bigint not null);`);
  const campos = "id::int, tipo, nome, texto, boneca, extra, criado";
  const linhas = async (sql, v) => (await pool.query(sql, v)).rows;
  return {
    duravel: true,
    publicos: (tipo) => linhas(`select ${campos} from mural where aprovado and tipo = $1 order by id desc limit 60`, [tipo]),
    pendentes: () => linhas(`select ${campos}, denuncias from mural where not aprovado order by id limit 300`),
    criar: (r) => linhas("insert into mural (tipo, nome, texto, boneca, extra) values ($1, $2, $3, $4, $5)", [r.tipo, r.nome, r.texto, r.boneca, r.extra]),
    aprovar: (id) => linhas("update mural set aprovado = true, denuncias = 0 where id = $1", [id]),
    apagar: (id) => linhas("delete from mural where id = $1", [id]),
    denunciar: (id) => linhas("update mural set denuncias = denuncias + 1, aprovado = aprovado and denuncias + 1 < $2 where id = $1", [id, DENUNCIAS]),
    visitar: async () => Number((await linhas("insert into contador values ('visitas', 1) on conflict (nome) do update set total = contador.total + 1 returning total"))[0].total),
  };
}

async function arquivo(pasta) {
  const onde = path.join(pasta, "mural.json");
  let d = { proximo: 1, visitas: 0, itens: [] };
  try {
    d = JSON.parse(await fs.readFile(onde, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  let fila = Promise.resolve();
  const salvar = () => (fila = fila.catch(() => {}).then(async () => {
    await fs.mkdir(pasta, { recursive: true });
    await fs.writeFile(onde + ".novo", JSON.stringify(d));
    await fs.rename(onde + ".novo", onde);
  }));
  const achar = (id) => d.itens.find((i) => i.id === id);
  const publico = ({ aprovado, denuncias, ...r }) => r;
  return {
    duravel: false,
    publicos: async (tipo) => d.itens.filter((i) => i.aprovado && i.tipo === tipo).reverse().slice(0, 60).map(publico),
    pendentes: async () => d.itens.filter((i) => !i.aprovado).map(({ aprovado, ...r }) => r),
    criar: (r) => { d.itens.push({ id: d.proximo++, ...r, aprovado: false, denuncias: 0, criado: new Date().toISOString() }); return salvar(); },
    aprovar: (id) => { const i = achar(id); if (i) Object.assign(i, { aprovado: true, denuncias: 0 }); return salvar(); },
    apagar: (id) => { d.itens = d.itens.filter((i) => i.id !== id); return salvar(); },
    denunciar: (id) => { const i = achar(id); if (i && ++i.denuncias >= DENUNCIAS) i.aprovado = false; return salvar(); },
    visitar: async () => { d.visitas++; await salvar(); return d.visitas; },
  };
}
