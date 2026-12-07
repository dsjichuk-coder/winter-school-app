-- 서버 전용 데이터 함수. 브라우저용(publishable) 키로 호출하되, 서버만 아는 비밀값이 맞아야 동작합니다.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_secret (secret text not null);

create or replace function public.app_q(
  p_secret text, p_op text, p_table text,
  p_filter jsonb default '{}'::jsonb, p_row jsonb default null, p_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  w text := 'true';
  k text;
  ord text := '';
  lim text := '';
  cols text;
  res jsonb;
begin
  if p_secret is null or not exists (select 1 from private.app_secret where secret = p_secret) then
    raise exception 'unauthorized';
  end if;
  if p_table not in ('students','attendance','plans','sessions','notices','questions','question_images','guards') then
    raise exception 'bad table';
  end if;

  if p_op = 'list' then
    for k in select jsonb_object_keys(coalesce(p_filter->'eq','{}')) loop
      w := w || format(' and %I = %L', k, p_filter->'eq'->>k);
    end loop;
    for k in select jsonb_object_keys(coalesce(p_filter->'gte','{}')) loop
      w := w || format(' and %I >= %L', k, p_filter->'gte'->>k);
    end loop;
    for k in select jsonb_object_keys(coalesce(p_filter->'lte','{}')) loop
      w := w || format(' and %I <= %L', k, p_filter->'lte'->>k);
    end loop;
    for k in select jsonb_object_keys(coalesce(p_filter->'isNull','{}')) loop
      w := w || format(' and %I is %s null', k, case when (p_filter->'isNull'->>k)::boolean then '' else 'not' end);
    end loop;
    if p_filter ? 'order' then
      ord := format(' order by %I %s', p_filter->'order'->>0,
        case when p_filter->'order'->>1 = 'desc' then 'desc' else 'asc' end);
    end if;
    if p_filter ? 'limit' then
      lim := format(' limit %s', (p_filter->>'limit')::int);
    end if;
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (select * from %I where %s%s%s) t',
      p_table, w, ord, lim) into res;
    return res;

  elsif p_op = 'insert' then
    select string_agg(quote_ident(x), ',') into cols from jsonb_object_keys(p_row) x;
    execute format('insert into %I (%s) select %s from jsonb_populate_record(null::%I, $1) returning to_jsonb(%I.*)',
      p_table, cols, cols, p_table, p_table) using p_row into res;
    return res;

  elsif p_op = 'update' then
    select string_agg(quote_ident(x), ',') into cols from jsonb_object_keys(p_row) x;
    execute format('update %I set (%s) = (select %s from jsonb_populate_record(null::%I, $1)) where id = $2 returning to_jsonb(%I.*)',
      p_table, cols, cols, p_table, p_table) using p_row, p_id into res;
    return res;
  end if;
  raise exception 'bad op';
end $$;

revoke all on function public.app_q(text,text,text,jsonb,jsonb,uuid) from public;
grant execute on function public.app_q(text,text,text,jsonb,jsonb,uuid) to anon, authenticated, service_role;
