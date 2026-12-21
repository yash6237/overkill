/** Idempotent, so it is safe to run on every cold start. One statement per entry. */
export const SCHEMA: readonly string[] = [
  `create table if not exists reports (
    id text primary key,
    created_at timestamptz not null default now(),
    workload jsonb not null,
    result jsonb not null,
    monthly_savings double precision not null
  )`,
  `create table if not exists leads (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    report_id text not null references reports (id) on delete cascade,
    kind text not null check (kind in ('report', 'call', 'price_alert')),
    email text not null,
    company text,
    role text,
    spend_band text,
    unique (report_id, email, kind)
  )`,
  `create table if not exists rate_limits (
    bucket text not null,
    client text not null,
    window_start timestamptz not null,
    hits integer not null,
    primary key (bucket, client, window_start)
  )`,
  `create table if not exists llm_spend (
    day date primary key,
    micro_usd bigint not null
  )`,
];
