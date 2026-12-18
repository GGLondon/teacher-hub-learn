-- Private pilot. No PostgREST access. The runtime has no membership administration rights.
create schema learn_class;
revoke all on schema learn_class from public, anon, authenticated;
create role learn_class_web nologin;
create table learn_class.accounts (
 id uuid primary key default gen_random_uuid(),
 login text unique not null,
 display_name text not null,
 role text not null check(role in ('teacher','student')),
 class_code text not null,
 secret text not null,
 temporary_until timestamptz,
 version integer not null default 1,
 welcomed_at timestamptz,
 constraint valid_login check ((role='student' and login ~ '^[0-9]{5}$') or (role='teacher' and position('@' in login)>1))
);
create table learn_class.sessions (
 token text primary key, account uuid references learn_class.accounts on delete cascade not null,
 version integer not null, expires timestamptz not null
);
create table learn_class.attempts (
 account uuid primary key references learn_class.accounts on delete cascade,
 since timestamptz not null, attempts int not null
);
revoke all on all tables in schema learn_class from public, anon, authenticated;
grant usage on schema learn_class to learn_class_web;
grant select,update(secret,temporary_until,version,welcomed_at) on learn_class.accounts to learn_class_web;
grant select,insert,delete on learn_class.sessions to learn_class_web;
grant select,insert,update,delete on learn_class.attempts to learn_class_web;
