-- =====================================================================
-- Observatório de Vulnerabilidade Socioenergética de Salvador
-- Esquema PostgreSQL (Supabase)
--
-- Princípios:
--   * cada observação preserva território, indicador, fonte e ano;
--   * ausência de dado = valor NULL com status, nunca zero;
--   * indicadores estaduais (EPE) só podem ser gravados em territórios
--     do tipo 'Estado' — a trigger abaixo impede replicá-los em bairros;
--   * o frontend usa apenas a chave anônima com RLS somente-leitura.
-- Execute no SQL Editor do Supabase, antes de 002_seed.sql.
-- =====================================================================

create table if not exists territorios (
  id                 text primary key,
  nome               text not null,
  codigo_ibge        text unique,
  tipo               text not null check (tipo in ('Bairro', 'Município', 'Estado')),
  territorio_pai_id  text references territorios (id),
  em_foco            boolean not null default false  -- Beiru/Tancredo Neves e Pernambués
);

create table if not exists fontes (
  id              text primary key,
  instituicao     text not null,
  titulo          text not null,
  url             text not null,
  arquivo         text,          -- nome do arquivo oficial efetivamente processado
  escala          text,          -- escala geográfica publicada pela fonte
  ano_referencia  int,
  data_acesso     date not null
);

create table if not exists indicadores (
  id             text primary key,
  nome           text not null,
  descricao      text not null,
  dimensao       text not null check (dimensao in
                   ('Demográfica','Econômica','Social','Habitacional','Urbana','Energética','Socioenergética')),
  unidade        text not null,
  metodologia    text not null,
  formula        text,          -- obrigatória para derivados/proxies
  variaveis      text,          -- códigos das variáveis oficiais usadas (ex.: V00001)
  classificacao  text not null check (classificacao in
                   ('Dado observado','Indicador derivado','Proxy/estimativa')),
  escala         text not null check (escala in ('Bairro','Estado')),
  limitacoes     text not null,
  ordem          int not null default 100,
  constraint formula_obrigatoria check (classificacao = 'Dado observado' or formula is not null)
);

create table if not exists observacoes (
  id            bigint generated always as identity primary key,
  territorio_id text not null references territorios (id) on delete cascade,
  indicador_id  text not null references indicadores (id) on delete cascade,
  fonte_id      text not null references fontes (id),
  ano           int  not null check (ano between 1990 and 2100),
  valor         numeric,                       -- NULL quando indisponível/sigiloso
  numerador     numeric,                       -- rastreabilidade de derivados
  denominador   numeric,
  status        text not null default 'disponivel'
                  check (status in ('disponivel','sigiloso','indisponivel')),
  unique (territorio_id, indicador_id, fonte_id, ano),
  constraint valor_status check ((status = 'disponivel') = (valor is not null))
);

create index if not exists observacoes_filtro_idx on observacoes (indicador_id, ano, territorio_id);

-- Geometrias oficiais (GeoJSON em EPSG:4326) para o mapa
create table if not exists geometrias (
  territorio_id text primary key references territorios (id) on delete cascade,
  geojson       jsonb not null,
  fonte_id      text not null references fontes (id),
  crs_origem    text not null,
  ano           int  not null
);

create table if not exists analises (
  id            bigint generated always as identity primary key,
  titulo        text not null,
  descricao     text not null,
  data_criacao  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Regra metodológica: escala do indicador = tipo do território
-- (impede atribuir dados estaduais da EPE aos bairros)
-- ---------------------------------------------------------------------
create or replace function checa_escala_observacao() returns trigger
language plpgsql as $$
declare
  escala_ind text;
  tipo_terr  text;
begin
  select escala into escala_ind from indicadores where id = new.indicador_id;
  select tipo   into tipo_terr  from territorios where id = new.territorio_id;
  if escala_ind = 'Estado' and tipo_terr <> 'Estado' then
    raise exception 'Indicador % é estadual e não pode ser gravado no território % (%)',
      new.indicador_id, new.territorio_id, tipo_terr;
  end if;
  if escala_ind = 'Bairro' and tipo_terr = 'Estado' then
    raise exception 'Indicador % é de bairro e não pode ser gravado no estado', new.indicador_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_checa_escala on observacoes;
create trigger trg_checa_escala before insert or update on observacoes
  for each row execute function checa_escala_observacao();

-- ---------------------------------------------------------------------
-- View de consulta: filtra por bairro, ano, fonte e dimensão
-- ---------------------------------------------------------------------
create or replace view vw_observacoes with (security_invoker = true) as
select o.id, o.territorio_id, t.nome as territorio, t.tipo as tipo_territorio, t.em_foco,
       o.indicador_id, i.nome as indicador, i.dimensao, i.unidade, i.classificacao, i.escala,
       o.fonte_id, f.instituicao, o.ano, o.valor, o.numerador, o.denominador, o.status
from observacoes o
join territorios t on t.id = o.territorio_id
join indicadores i on i.id = o.indicador_id
join fontes f      on f.id = o.fonte_id;

-- ---------------------------------------------------------------------
-- RLS: leitura pública, escrita só com service_role (ETL)
-- ---------------------------------------------------------------------
alter table territorios enable row level security;
alter table fontes      enable row level security;
alter table indicadores enable row level security;
alter table observacoes enable row level security;
alter table geometrias  enable row level security;
alter table analises    enable row level security;

do $$
declare t text;
begin
  foreach t in array array['territorios','fontes','indicadores','observacoes','geometrias','analises'] loop
    execute format('drop policy if exists leitura_publica on %I', t);
    execute format('create policy leitura_publica on %I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

grant select on vw_observacoes to anon, authenticated;
