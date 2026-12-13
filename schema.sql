-- این کد را یک‌بار در Supabase > SQL Editor اجرا کن.
create table if not exists public.class_votes (
  id bigint generated always as identity primary key,
  first_name text not null,
  last_name text not null,
  normalized_name text not null,
  choice text not null check (choice in ('yes', 'no')),
  created_at timestamptz not null default now()
);

create unique index if not exists class_votes_one_per_name
on public.class_votes (normalized_name);

alter table public.class_votes enable row level security;

-- رأی‌ها مستقیماً از مرورگر خوانده یا ویرایش نمی‌شوند؛ فقط توابع زیر در دسترس‌اند.
revoke all on public.class_votes from anon, authenticated;

create or replace function public.submit_class_vote(
  p_first_name text,
  p_last_name text,
  p_choice text
)
returns table (yes_count bigint, no_count bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_first text := btrim(p_first_name);
  clean_last text := btrim(p_last_name);
  clean_name text;
begin
  if clean_first = '' or clean_last = '' or length(clean_first) > 40 or length(clean_last) > 50 then
    raise exception 'نام یا نام خانوادگی معتبر نیست';
  end if;
  if p_choice not in ('yes', 'no') then
    raise exception 'انتخاب معتبر نیست';
  end if;

  clean_name := lower(regexp_replace(clean_first || ' ' || clean_last, '\s+', ' ', 'g'));

  insert into public.class_votes(first_name, last_name, normalized_name, choice)
  values (clean_first, clean_last, clean_name, p_choice);

  return query
    select count(*) filter (where choice = 'yes'),
           count(*) filter (where choice = 'no')
    from public.class_votes;
end;
$$;

create or replace function public.get_poll_results()
returns table (yes_count bigint, no_count bigint)
language sql
security definer
set search_path = public
as $$
  select count(*) filter (where choice = 'yes'),
         count(*) filter (where choice = 'no')
  from public.class_votes;
$$;

grant execute on function public.submit_class_vote(text, text, text) to anon, authenticated;
grant execute on function public.get_poll_results() to anon, authenticated;
