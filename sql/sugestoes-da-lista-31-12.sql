-- The Watchlist: sugestões da lista dos amigos (31/12/2026). Rodar uma vez no editor SQL do Supabase.
-- O app funciona sem isto: usa sugestoes_comeco (15 títulos, sem nota) e guarda "Não é para mim" só no aparelho.
-- 1) sugestoes_da_lista: até 60 títulos de quem já é amigo aceito, e do dono, só de quem deixa compartilhar.
--    Não traz o que a pessoa já tem, o que o amigo abandonou nem o que ele avaliou com 1 ou 2.
create or replace function public.sugestoes_da_lista()
returns table(titulo text, tipo text, ano integer, imagem_url text, genero text, vibe text, resumo text, carga text, duracao text,
              streaming text[], tmdb_id integer, tmdb_media text, quem text, qtd integer, nota_amigo integer, nota_de text, visto boolean)
language sql stable security definer set search_path = public as $$
  with fontes as (
    select p.id, split_part(coalesce(p.nome, ''), ' ', 1) as nome from profiles p
    where p.status = 'aprovado' and p.id <> auth.uid() and coalesce(p.compartilhar_assistindo, true)
      and (p.papel = 'dono' or exists (select 1 from amizades a where a.status = 'aceita'
            and ((a.de = auth.uid() and a.para = p.id) or (a.para = auth.uid() and a.de = p.id))))
  ), cand as (
    select t.*, f.nome as fonte_nome,
           case when t.tmdb_id is not null then coalesce(t.tmdb_media, '') || ':' || t.tmdb_id else lower(t.titulo) end as k
    from titles t join fontes f on f.id = t.user_id
    where t.imagem_url is not null and t.status <> 'Abandonei' and coalesce(t.minha_nota, 5) > 2
      and exists (select 1 from profiles me where me.id = auth.uid() and me.status = 'aprovado')
      and not exists (select 1 from titles m where m.user_id = auth.uid()
            and ((m.tmdb_id is not null and m.tmdb_id = t.tmdb_id and m.tmdb_media is not distinct from t.tmdb_media)
                 or ((m.tmdb_id is null or t.tmdb_id is null) and lower(m.titulo) = lower(t.titulo))))
  ), uni as (
    select distinct on (k) * from cand order by k, minha_nota desc nulls last, created_at
  ), ag as (
    select k, count(distinct user_id)::int as qtd, string_agg(distinct fonte_nome, ', ') as quem,
           bool_or(status in ('Concluída', 'Assistindo', 'Em Pausa', 'Aguardando Nova Temporada')) as visto
    from cand group by k
  )
  select u.titulo, u.tipo, u.ano, u.imagem_url, u.genero, u.vibe, u.resumo, u.carga, u.duracao, u.streaming,
         u.tmdb_id, u.tmdb_media, a.quem, a.qtd, u.minha_nota::int, case when u.minha_nota is not null then u.fonte_nome end, a.visto
  from uni u join ag a using (k)
  order by u.minha_nota desc nulls last, a.visto desc, a.qtd desc, u.created_at desc limit 60;
$$;
revoke execute on function public.sugestoes_da_lista() from public, anon;
grant execute on function public.sugestoes_da_lista() to authenticated;

-- 2) "Não é para mim": cada pessoa só lê e muda as próprias recusas.
create table if not exists public.sugestoes_recusadas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null check (char_length(chave) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, chave)
);
alter table public.sugestoes_recusadas enable row level security;
drop policy if exists "recusas da própria pessoa" on public.sugestoes_recusadas;
create policy "recusas da própria pessoa" on public.sugestoes_recusadas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.sugestoes_recusadas from anon;
grant select, insert, update, delete on public.sugestoes_recusadas to authenticated;
