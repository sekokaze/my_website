begin;
create table public.ny27_v2_scores(
 tag bigint generated always as identity primary key,
 owner_hash bytea not null, nick text not null, game int not null, job text not null,
 points int not null, health int not null, changed timestamptz not null,
 source_hash bytea, unique(owner_hash, nick, game, job)
);
alter table public.ny27_v2_scores enable row level security;
revoke all on public.ny27_v2_scores from public,anon,authenticated;
revoke all on sequence public.ny27_v2_scores_tag_seq from public,anon,authenticated;
create index on public.ny27_v2_scores(changed);
create index on public.ny27_v2_scores(game,job,points desc,health desc);
create function public.ny27_v2_board(g int, entry jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 stop_at constant timestamptz:='2027-01-01 00:00+08';
 who bytea; src bytea; nm text; j text; p int; hp int; k int; t int; ch int; rs int; sq int; sh int;
 existing public.ny27_v2_scores%rowtype; stamp timestamptz; label bigint;
begin
 if g is null or g not between 0 and 2 then return '"invalid"'; end if;
 if entry is null then
   return jsonb_build_object('closed',clock_timestamp()>=stop_at,'rows',
     (select coalesce(jsonb_agg(r order by r.role,r.place,r.tag),'[]') from
       (select tag,nick as who,job as role,points as n,health as hp,
        rank() over(partition by job order by points desc,health desc) as place
        from public.ny27_v2_scores where game=g) r where r.place<=100));
 end if;
 if clock_timestamp()>=stop_at then return '"closed"'; end if;
 if jsonb_typeof(entry)<>'object' or octet_length(entry::text)>1024
   or (entry->>'owner') is null or entry->>'owner' !~ '^[0-9a-f]{64}$'
   or (entry->>'source') is null or entry->>'source' !~ '^[0-9a-f]{64}$'
   or entry->>'public' is distinct from 'true' then return '"invalid"';end if;
 who:=sha256(convert_to(entry->>'owner','UTF8'));
 src:=sha256(convert_to((entry->>'source')||current_date::text,'UTF8'));
 nm:=btrim(normalize(entry->>'nick',NFKC));
 j:=coalesce(entry->>'job','');
 p:=(entry->>'points')::int; hp:=coalesce((entry->>'hp')::int,0);
 k:=(entry->>'kills')::int; t:=(entry->>'seconds')::int;
 if g=2 then
   if jsonb_typeof(entry->'explore') is distinct from 'array' then return '"invalid"'; end if;
   if jsonb_array_length(entry->'explore')<>4 or exists(
      select from jsonb_array_elements(entry->'explore') a where jsonb_typeof(a)<>'number' or a::text !~ '^[0-9]{1,2}$')
      then return '"invalid"'; end if;
   ch:=(entry->'explore'->>0)::int; rs:=(entry->'explore'->>1)::int;
   sq:=(entry->'explore'->>2)::int; sh:=(entry->'explore'->>3)::int;
 end if;
 if nm is null or char_length(nm) not between 1 and 16
   or nm collate "C" ~ U&'[[:cntrl:]<>#@/\0080-\009f\200b-\200f\2028-\202e\2060-\206f\feff]'
   or lower(nm) ~ '(www[.]|https?:|[0-9]{7}|[a-z0-9][.][a-z]|加微|微信|赌博|代刷|返利|博彩|傻逼|去死)'
   or p is null or p<=0 or j<>'' or (g<>1 and hp<>0)
   or jsonb_typeof(entry->'win') is distinct from 'boolean'
   or jsonb_typeof(entry->'public') is distinct from 'boolean'
   -- Infinite waves. A boss spawns every 55 seconds. Splits and upgrades increase rewards.
   or (g=0 and (t is null or t not between 0 and 86400 or k is null or k<1
     or k>12::bigint*(t::bigint+1)*(1+t/35) or p<80::bigint*k
     or p>least(2147483647::numeric,(340::numeric*k+3400::numeric*(t/55)*(1+t/55))*(1.25+0.15*k)+k)
     or (entry->>'win')::boolean is distinct from (t>=180)))
   -- One continuous campaign. Allow kills during the next incomplete wave.
   or (g=1 and (p>1000 or hp not between 0 and 20 or entry->>'hp' is null
     or k is null or k<0 or k>3::bigint*(p::bigint+1)*(p::bigint+13)
     or (entry->>'win')::boolean is distinct from (p>=8)))
   -- Finite objectives only. Currency and repeatable combats do not score.
   or (g=2 and (ch>17 or rs>3 or sq>4 or sh>3 or p<>10*ch+20*rs+50*sq+100*sh))
 then return '"invalid"';end if;
 if not pg_try_advisory_xact_lock(2701074) then return '"busy"';end if;
 stamp:=clock_timestamp();
 if stamp>=stop_at then return '"closed"';end if;
 select * into existing from public.ny27_v2_scores where owner_hash=who and nick=nm and game=g and job=j;
 if found and (existing.points,existing.health)>=(p,hp) then
   return jsonb_build_object('status','kept','tag',existing.tag);
 end if;
 if exists(select from public.ny27_v2_scores where owner_hash=who and changed>stamp-interval '5 seconds')
   or (select count(*) from public.ny27_v2_scores where changed>stamp-interval '1 minute' and source_hash=src)>=15
   or (select count(*) from public.ny27_v2_scores where changed>stamp-interval '1 minute')>=120
   or (select count(*) from public.ny27_v2_scores where changed>stamp-interval '1 day')>=5000
 then return '"busy"'; end if;
 update public.ny27_v2_scores set source_hash=null where source_hash is not null and changed<stamp-interval '1 minute';
 insert into public.ny27_v2_scores(owner_hash,nick,game,job,points,health,changed,source_hash)
 values(who,nm,g,j,p,hp,stamp,src)
 on conflict(owner_hash,nick,game,job) do update set points=excluded.points,health=excluded.health,
 changed=excluded.changed,source_hash=excluded.source_hash returning tag into label;
 return jsonb_build_object('status','saved','tag',label);
exception when invalid_text_representation or numeric_value_out_of_range then return '"invalid"';
end $$;
revoke all on function public.ny27_v2_board(int,jsonb) from public,anon,authenticated;
grant execute on function public.ny27_v2_board(int,jsonb) to anon;
notify pgrst,'reload schema';
commit;
