-- Progresso na conta (gamezi_progresso): junta em vez de trocar, cada um vê só o seu e ninguém grava direto na tabela.
-- E o ranking recusa resultado impossível pelo tempo.
\set ON_ERROR_STOP 1
insert into auth.users values ('11111111-1111-1111-1111-111111111111','a@x'), ('22222222-2222-2222-2222-222222222222','b@x') on conflict do nothing;
set role authenticated;
do $$
declare r record; n int; recusou boolean; j text; dia int;
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
  -- aparelho 1 e, depois, aparelho 2, que não sabia do dia 1
  perform public.gamezi_salvar_progresso('contazi', 'Ana', '{"partidas": 10, "recorde": 700}', '{"1": {"acertos": 800}, "2": {"acertos": 500}}');
  perform public.gamezi_salvar_progresso('contazi', '', '{"partidas": 4, "recorde": 900, "online": 2}', '{"2": {"acertos": 999}, "3": {"acertos": 600}}');
  select * into r from public.gamezi_progresso where jogo = 'contazi';
  if r.nick <> 'Ana' or r.stats <> '{"partidas": 10, "recorde": 900, "online": 2}'::jsonb then raise exception 'stats: %', r; end if;
  if r.diario <> '{"1": {"acertos": 800}, "2": {"acertos": 500}, "3": {"acertos": 600}}'::jsonb then raise exception 'diario: %', r.diario; end if;
  -- outra pessoa não vê
  perform set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
  select count(*) into n from public.gamezi_progresso;
  if n <> 0 then raise exception 'viu o progresso de outra pessoa'; end if;
  recusou := false;
  begin insert into public.gamezi_progresso (user_id, jogo) values (auth.uid(), 'contazi'); exception when insufficient_privilege then recusou := true; end;
  if not recusou then raise exception 'gravou direto na tabela'; end if;
  recusou := false;
  begin perform public.gamezi_salvar_progresso('outro', '', '{}', '{}'); exception when others then recusou := true; end;
  if not recusou then raise exception 'aceitou jogo desconhecido'; end if;
  recusou := false;
  begin perform public.gamezi_salvar_progresso('contazi', '', '{}', '{"abc": 1}'); exception when others then recusou := true; end;
  if not recusou then raise exception 'aceitou dia inválido'; end if;
  raise notice 'progresso ok (junta, privado, só pela função)';

  -- resultado impossível pelo tempo
  foreach j in array array['datazi', 'maisoumenozi', 'cravazi', 'tamanhozi', 'emojizi', 'contazi', 'memorizi', 'fotozi', 'censurazi', 'corzi', 'gamezi'] loop
    dia := ((now() at time zone 'utc')::date - (case when j = 'gamezi' then date '2026-12-30' when j in ('fotozi','censurazi','corzi') then date '2026-10-26' when j in ('emojizi','contazi','memorizi') then date '2026-10-23'
      when j = 'tamanhozi' then date '2026-10-13' when j = 'datazi' then date '2026-10-08' else date '2026-10-09' end)) + 2;
    for n in 1..2 loop
      recusou := false;
      begin execute format('select public.%I($1, $2, $3, $4)', j || '_registrar_diario') using dia, 'Beto', 8, case when n = 1 then 100 end;
      exception when others then recusou := true; end;
      if not recusou then raise exception '% aceitou resultado impossível', j; end if;
    end loop;
    execute format('select public.%I($1, $2, $3, $4)', j || '_registrar_diario') using dia, 'Beto', 8, 2000;
    select count(*) into n from public.gamezi_ranking_dia(j, dia, 10);
    if n <> 1 then raise exception '% não aceitou resultado possível', j; end if;
  end loop;
  raise notice 'ranking ok (recusa resultado impossível pelo tempo nos 10 jogos)';
end $$;
