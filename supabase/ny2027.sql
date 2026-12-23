begin;
create table public.danmaku_2027 (
 id bigint generated always as identity primary key,
 posted timestamptz not null default clock_timestamp(),
 nick text not null check(char_length(nick) between 1 and 16),
 wish text not null check(char_length(wish) between 1 and 60),
 bucket text not null
);
alter table public.danmaku_2027 enable row level security;
revoke all on public.danmaku_2027 from public, anon, authenticated;
revoke all on sequence public.danmaku_2027_id_seq from public, anon, authenticated;
create index on public.danmaku_2027(posted);
create function public.ny2027(action text, nickname text default '', blessing text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 h jsonb := current_setting('request.headers',true)::jsonb;
 n text; w text; b text; v text; item record;
begin
 if action='recent' then
   return (select coalesce(jsonb_agg(r),'[]') from
    (select id,nick,wish from public.danmaku_2027 order by id desc limit 12) r);
 end if;
 if action is distinct from 'publish' or nickname is null or blessing is null
    or octet_length(nickname)+octet_length(blessing)>512 then return '"invalid"'; end if;
 n:=btrim(normalize(nickname,NFKC)); w:=btrim(normalize(blessing,NFKC));
 v:=regexp_replace(lower(n||' '||w),'[[:space:]]','','g');
 if char_length(n) not between 1 and 16 or char_length(w) not between 1 and 60
    or (n||w) collate "C" ~ U&'[[:cntrl:]<>\0080-\009f\200b-\200f\2028-\202e\2060-\206f\feff]'
    or v ~ '(https?[:/]|www[.]|[a-z0-9][.][a-z]{2,}|@|[0-9]{7}|加微|微信|博彩|赌博|代刷|返利|傻逼|妈的|操你|去死|(.)\2{7})'
 then return '"invalid"'; end if;
 -- Short-lived traffic bucket. Never return headers, addresses or bucket values.
 b:=encode(sha256(convert_to(coalesce(nullif(h->>'cf-connecting-ip',''),
    split_part(h->>'x-forwarded-for',',',1),'shared')||current_date::text,'UTF8')),'hex');
 if not pg_try_advisory_xact_lock(27122701) then return '"busy"'; end if;
 if exists(select from public.danmaku_2027 where posted>now()-interval '10 seconds' and bucket=b)
    or exists(select from public.danmaku_2027 where posted>now()-interval '1 minute' and wish=w)
    or (select count(*) from public.danmaku_2027 where posted>now()-interval '1 minute')>=30
    or (select count(*) from public.danmaku_2027 where posted>now()-interval '1 day')>=1000
 then return '"busy"'; end if;
 update public.danmaku_2027 set bucket='' where posted<now()-interval '10 seconds' and bucket<>'';
 insert into public.danmaku_2027(nick,wish,bucket) values(n,w,b) returning id,nick,wish into item;
 perform realtime.send('{}'::jsonb,'refresh','brainyxia-2027',false);
 return to_jsonb(item);
end $$;
revoke all on function public.ny2027(text,text,text) from public,anon,authenticated;
grant execute on function public.ny2027(text,text,text) to anon;
commit;
