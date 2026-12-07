-- 크쌤 윈터스쿨 DB 구조. Supabase SQL Editor에서 한 번 실행합니다.
-- 모든 접근은 서버(Vercel)에서 service_role 키로만 하고, 브라우저에서 직접 DB에 접근하지 않습니다.

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  grade text default '',
  school text default '',
  seat int,
  pin_hash text not null,
  parent_name text default '',
  parent_phone text default '',
  report_token text unique not null,
  daily_goal_hours numeric default 7,
  memo text default '',
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  date date not null,
  check_in timestamptz,
  check_out timestamptz,
  plan_checked_at timestamptz,
  created_at timestamptz default now(),
  unique (student_id, date)
);

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  date date not null,
  slot int not null,
  subject text default '',
  material text default '',
  range_text text default '',
  created_at timestamptz default now(),
  unique (student_id, date, slot)
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  date date not null,
  slot int not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  seconds int,
  completion int check (completion in (0,20,40,60,80,100)),
  is_self boolean default false,
  created_at timestamptz default now()
);
create index if not exists sessions_student_date on sessions (student_id, date);

-- 학부모 알림 대기열(카톡 공유 버튼용). kind: checkin | report
create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  date date not null,
  kind text not null,
  sent_at timestamptz,
  created_at timestamptz default now()
);

-- 질문(2차 AI 질의응답 연결 지점). answered_by: ai | teacher
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  subject text default '',
  question text not null,
  answer text,
  answered_by text,
  status text default 'pending',
  answered_at timestamptz,
  created_at timestamptz default now()
);

-- 브라우저용 anon 키로는 아무것도 못 읽게 RLS만 켜고 정책은 두지 않습니다.
alter table students enable row level security;
alter table attendance enable row level security;
alter table plans enable row level security;
alter table sessions enable row level security;
alter table notices enable row level security;
alter table questions enable row level security;

-- 질문 사진 (12/7 추가). 목록 조회를 가볍게 하려고 질문과 분리
alter table questions add column if not exists has_image boolean default false;
create table if not exists question_images (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  data text not null,
  created_at timestamptz default now()
);
alter table question_images enable row level security;

-- 로그인 잠금 (12/7 추가)
alter table students add column if not exists pin_fails int default 0;
alter table students add column if not exists pin_locked_until timestamptz;
alter table students alter column daily_goal_hours set default 5;
create table if not exists guards (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  fails int default 0,
  locked_until timestamptz,
  created_at timestamptz default now()
);
alter table guards enable row level security;
