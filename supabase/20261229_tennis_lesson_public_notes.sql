-- 테니스 레슨 공개 노트(/lesson/notes). 주인 결정 2026-12-29.
-- 원문(raw)은 지금처럼 주인 일지에만 둔다. 공개 페이지에는 클로드가 원문을 읽고
-- 개인적인 내용(건강·회사 사람 등)을 빼고 쓴 요약본(summary)과 팁(tips)만 나간다.
--
-- summary 는 화면에서 쓰지 않는다. scripts/lesson-tips.mjs summary <id> 로 클로드가 채운다.
-- 요약본이 비어 있는 일지는 공개 페이지에 나오지 않는다(= 공개하지 않을 일지는 요약본을 비워 둔다).
-- 공개 목록 함수는 계정 번호를 받지 않는다 — 요약본은 클로드 도구로만 채워지므로 사실상 주인 일지만 나온다.
--
-- 적용: Supabase 대시보드 > SQL Editor에서 실행. 여러 번 실행해도 안전하다.
-- (20261016_tennis_lessons_by_account.sql 이 먼저 실행돼 있어야 한다)

alter table public.tennis_lesson_entries
  add column if not exists summary text not null default '';

-- 한 줄 → 주인 화면이 쓰는 모양 (summary 추가)
create or replace function public.tennis_lesson_json(e public.tennis_lesson_entries)
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'id', e.id,
    'date', to_char(e.date, 'YYYY-MM-DD'),
    'parts', e.parts,
    'raw', e.raw,
    'tips', e.tips,
    'summary', e.summary,
    'tipsAt', case when e.tips_at is null then null
                   else to_char(e.tips_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end,
    'activityId', e.activity_id,
    'rawAt', to_char(e.raw_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'sourceId', e.source_id
  );
$$;

-- 요약본 채우기 (클로드 도구 전용). 빈 글자를 넘기면 공개 페이지에서 내려간다.
create or replace function public.tennis_lesson_set_summary(p_user_id uuid, p_id uuid, p_summary text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row tennis_lesson_entries;
begin
  update tennis_lesson_entries
     set summary = coalesce(btrim(p_summary), '')
   where id = p_id
     and user_id = p_user_id
  returning * into v_row;

  if not found then
    raise exception 'NOT_FOUND';
  end if;

  return tennis_lesson_json(v_row);
end;
$$;

-- 공개 노트: 요약본이 있는 일지만, 원문·계정·id 없이 날짜·구성·요약본·팁만.
create or replace function public.tennis_lesson_public_list()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', to_char(e.date, 'YYYY-MM-DD'),
        'parts', e.parts,
        'summary', e.summary,
        'tips', e.tips
      )
      order by e.date desc, e.created_at desc
    ),
    '[]'::jsonb
  )
  from tennis_lesson_entries e
  where e.summary <> '';
$$;

grant execute on function public.tennis_lesson_public_list() to anon, authenticated;
