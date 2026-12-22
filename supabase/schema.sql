-- ============================================================================
-- Ampla Desk - Schema SQL para Supabase (PostgreSQL + Storage)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. Categorias de Demandas
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  cor text not null default '#2563eb',
  created_at timestamptz not null default now()
);

-- 2. Responsáveis (Funcionários)
create table if not exists public.responsaveis (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cargo text default '',
  email text default '',
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Negócios (Empresas Clientes e Estabelecimentos Fornecedores)
create table if not exists public.negocios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cnpj text not null default '',
  tipo text not null check (tipo in ('Empresa', 'Estabelecimento')),
  telefone text default '',
  email text default '',
  observacoes text default '',
  created_at timestamptz not null default now()
);

-- 4. Tickets / Demandas
create table if not exists public.tickets (
  id bigserial primary key,
  titulo text not null,
  data_demanda date not null default current_date,
  prazo_final date,
  data_conclusao timestamptz,
  descricao text default '',
  categoria_id uuid references public.categorias(id) on delete set null,
  categoria_nome text default '',
  negocio_id uuid references public.negocios(id) on delete set null,
  negocio_nome text default '',
  cnpj text default '',
  tipo_negocio text not null default 'Empresa' check (tipo_negocio in ('Empresa', 'Estabelecimento')),
  urgencia text not null default 'Média' check (urgencia in ('Baixa', 'Média', 'Alta', 'Crítica')),
  status text not null default 'Aberto' check (status in ('Aberto', 'Em Andamento', 'Aguardando', 'Concluído')),
  solicitante text default '',
  canal_origem text not null default 'Interno' check (canal_origem in ('WhatsApp', 'E-mail', 'Telefone', 'Interno')),
  responsaveis text[] not null default '{}',
  link_drive text default '',
  anexos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Comentários da Demanda
create table if not exists public.ticket_comentarios (
  id uuid primary key default gen_random_uuid(),
  ticket_id bigint not null references public.tickets(id) on delete cascade,
  autor text not null default 'Equipe',
  texto text not null,
  created_at timestamptz not null default now()
);

-- Índices úteis
create index if not exists idx_tickets_status on public.tickets(status);
create index if not exists idx_tickets_prazo on public.tickets(prazo_final);
create index if not exists idx_comentarios_ticket on public.ticket_comentarios(ticket_id);

-- Políticas de acesso (RLS) abertas para equipe interna (ajuste caso adicione Supabase Auth)
alter table public.categorias enable row level security;
alter table public.responsaveis enable row level security;
alter table public.negocios enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comentarios enable row level security;

drop policy if exists "Acesso equipe categorias" on public.categorias;
create policy "Acesso equipe categorias" on public.categorias for all using (true) with check (true);

drop policy if exists "Acesso equipe responsaveis" on public.responsaveis;
create policy "Acesso equipe responsaveis" on public.responsaveis for all using (true) with check (true);

drop policy if exists "Acesso equipe negocios" on public.negocios;
create policy "Acesso equipe negocios" on public.negocios for all using (true) with check (true);

drop policy if exists "Acesso equipe tickets" on public.tickets;
create policy "Acesso equipe tickets" on public.tickets for all using (true) with check (true);

drop policy if exists "Acesso equipe comentarios" on public.ticket_comentarios;
create policy "Acesso equipe comentarios" on public.ticket_comentarios for all using (true) with check (true);

-- 6. Bucket de Storage para Anexos
insert into storage.buckets (id, name, public)
values ('ticket-anexos', 'ticket-anexos', true)
on conflict (id) do nothing;

drop policy if exists "Public Read ticket-anexos" on storage.objects;
create policy "Public Read ticket-anexos"
on storage.objects for select
using (bucket_id = 'ticket-anexos');

drop policy if exists "Public Upload ticket-anexos" on storage.objects;
create policy "Public Upload ticket-anexos"
on storage.objects for insert
with check (bucket_id = 'ticket-anexos');

drop policy if exists "Public Delete ticket-anexos" on storage.objects;
create policy "Public Delete ticket-anexos"
on storage.objects for delete
using (bucket_id = 'ticket-anexos');
