begin;
create table public.ny27_scores(
 tag bigint generated always as identity primary key,
 owner_hash bytea not null, nick text not null, game int not null, job text not null,
 points int not null, health int not null, changed timestamptz not null,
 source_hash bytea, unique(owner_hash, nick, game, job)
);
alter table public.ny27_scores enable row level security;
revoke all on public.ny27_scores from public,anon,authenticated;
revoke all on sequence public.ny27_scores_tag_seq from public,anon,authenticated;
create index on public.ny27_scores(changed);
create index on public.ny27_scores(game,job,points desc,health desc);
create function public.ny27_board(g int, entry jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 stop_at constant timestamptz:='2027-01-01 00:00+08';
 who bytea; src bytea; nm text; j text; p int; hp int; k int; t int;
 existing public.ny27_scores%rowtype; stamp timestamptz; label bigint;
begin
 if g is null or g not between 0 and 2 then return '"invalid"'; end if;
 if entry is null then
   return jsonb_build_object('closed',clock_timestamp()>=stop_at,'rows',
     (select coalesce(jsonb_agg(r order by r.role,r.place,r.tag),'[]') from
       (select tag,nick as who,job as role,points as n,health as hp,
        rank() over(partition by job order by points desc,health desc) as place
        from public.ny27_scores where game=g) r where r.place<=100));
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
 if nm is null or char_length(nm) not between 1 and 16
   or nm collate "C" ~ U&'[[:cntrl:]<>#@/\0080-\009f\200b-\200f\2028-\202e\2060-\206f\feff]'
   or lower(nm) ~ '(www[.]|https?:|[0-9]{7}|[a-z0-9][.][a-z]|加微|微信|赌博|代刷|返利|博彩|傻逼|去死)'
   or p is null or p<0 or (g<>2 and j<>'') or (g<>1 and hp<>0)
   or (g=0 and (t is null or t not between 1 and 180 or k is null or k not between 0 and 1100
     or k>6*t+4 or p>1200000 or p<120*k or p>k*4000+(case when t>=55 then 120000 else 0 end)
     or (k=0 and p<>0) or (entry->>'win')::boolean is distinct from (t=180)))
   or (g=1 and (p>8 or hp not between 0 and 20 or (p=8)<>(hp>0) or k is null
     or k<0 or k>(array[10,24,38,58,76,98,124,136,136])[p+1] or (entry->>'win')::boolean is distinct from (p=8)))
   or (g=2 and (entry->>'win' is distinct from 'true' or j not in ('精铺实战派','AI Skill 卷王','白帽大链接宗师')
     or p-(case when j='白帽大链接宗师' then 17388 else 16088 end) not in (0,1800,2800,4600)))
 then return '"invalid"';end if;
 if not pg_try_advisory_xact_lock(2701073) then return '"busy"';end if;
 stamp:=clock_timestamp();
 if stamp>=stop_at then return '"closed"';end if;
 select * into existing from public.ny27_scores where owner_hash=who and nick=nm and game=g and job=j;
 if found and (existing.points,existing.health)>=(p,hp) then
   return jsonb_build_object('status','kept','tag',existing.tag);
 end if;
 if exists(select from public.ny27_scores where owner_hash=who and changed>stamp-interval '5 seconds')
   or (select count(*) from public.ny27_scores where changed>stamp-interval '1 minute' and source_hash=src)>=15
   or (select count(*) from public.ny27_scores where changed>stamp-interval '1 minute')>=120
   or (select count(*) from public.ny27_scores where changed>stamp-interval '1 day')>=5000
 then return '"busy"'; end if;
 update public.ny27_scores set source_hash=null where source_hash is not null and changed<stamp-interval '1 minute';
 insert into public.ny27_scores(owner_hash,nick,game,job,points,health,changed,source_hash)
 values(who,nm,g,j,p,hp,stamp,src)
 on conflict(owner_hash,nick,game,job) do update set points=excluded.points,health=excluded.health,
 changed=excluded.changed,source_hash=excluded.source_hash returning tag into label;
 return jsonb_build_object('status','saved','tag',label);
exception when invalid_text_representation or numeric_value_out_of_range then return '"invalid"';
end $$;
revoke all on function public.ny27_board(int,jsonb) from public,anon,authenticated;
grant execute on function public.ny27_board(int,jsonb) to anon;
commit;
