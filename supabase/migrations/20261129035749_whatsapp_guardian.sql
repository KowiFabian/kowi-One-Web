create schema kowi_wa_guardian;
revoke all on schema kowi_wa_guardian from public, anon, authenticated, service_role;
create table kowi_wa_guardian.policy (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 remaining_microeur bigint not null default 0 check(remaining_microeur >= 0),
 per_reply_microeur integer not null default 0 check(per_reply_microeur >= 0)
);
insert into kowi_wa_guardian.policy default values;
create table kowi_wa_guardian.reservations (
 message_key text primary key, sender_key text not null, at timestamptz not null default now()
);
create index on kowi_wa_guardian.reservations(at);
create table kowi_wa_guardian.incidents (
 at timestamptz not null default now(), reason text not null
);
create function public.kowi_wa_reserve(p_message text,p_sender text) returns text
language plpgsql security definer set search_path = '' as $$
declare
 cfg kowi_wa_guardian.policy%rowtype;
 day_start timestamptz := date_trunc('day',now(),'Europe/Madrid');
 global_used integer;
 sender_used integer;
 reason text;
begin
 if p_message is null or p_sender is null or p_message !~ '^[0-9a-f]{64}$' or p_sender !~ '^[0-9a-f]{64}$' then return 'invalid'; end if;
 select * into strict cfg from kowi_wa_guardian.policy where singleton for update;
 if not cfg.enabled then return 'disabled'; end if;
 if exists(select 1 from kowi_wa_guardian.reservations where message_key=p_message) then return 'duplicate'; end if;
 select count(*), count(*) filter(where sender_key=p_sender) into global_used,sender_used
 from kowi_wa_guardian.reservations where at >= day_start;
 if sender_used >= 20 then return 'sender_limit'; end if;
 if global_used >= 500 then return 'global_limit'; end if;
 if cfg.per_reply_microeur=0 or cfg.remaining_microeur < cfg.per_reply_microeur then reason := 'budget';
 elsif (select count(*) from kowi_wa_guardian.reservations where at > now()-interval '1 minute') >= 40 then reason := 'burst';
 end if;
 if reason is not null then
  update kowi_wa_guardian.policy set enabled=false where singleton;
  insert into kowi_wa_guardian.incidents(reason) values(reason);
  return reason;
 end if;
 insert into kowi_wa_guardian.reservations(message_key,sender_key) values(p_message,p_sender);
 update kowi_wa_guardian.policy set remaining_microeur=remaining_microeur-cfg.per_reply_microeur where singleton;
 return 'reserved';
end $$;
revoke all on function public.kowi_wa_reserve(text,text) from public,anon,authenticated;
grant execute on function public.kowi_wa_reserve(text,text) to service_role;
create extension if not exists pg_cron;
select cron.schedule('kowi-wa-guardian-retention','17 * * * *',$job$
 delete from kowi_wa_guardian.reservations where at < now()-interval '48 hours';
 delete from kowi_wa_guardian.incidents where at < now()-interval '30 days';
$job$);

-- One pending alert per stop condition. Credentials and verified CEO address live in Vault.
create extension if not exists pg_net;
alter table kowi_wa_guardian.incidents add column id bigint generated always as identity primary key,
 add column request_id bigint, add column last_attempt timestamptz, add column delivered_at timestamptz;
create function kowi_wa_guardian.alert_ceo() returns void
language plpgsql set search_path = '' as $$
declare
 api_key text;
 mailbox text;
 sender text;
 incident kowi_wa_guardian.incidents%rowtype;
 ticket bigint;
begin
 update kowi_wa_guardian.incidents i set delivered_at=now()
 from net._http_response r where r.id=i.request_id and r.status_code between 200 and 299 and i.delivered_at is null;
 select * into incident from kowi_wa_guardian.incidents where delivered_at is null
 and (last_attempt is null or last_attempt < now()-interval '15 minutes') order by id limit 1 for update skip locked;
 if not found then return; end if;
 select max(decrypted_secret) filter(where name='kowi_wa_resend'),
 max(decrypted_secret) filter(where name='kowi_wa_ceo_email'),
 max(decrypted_secret) filter(where name='kowi_wa_alert_from')
 into api_key,mailbox,sender from vault.decrypted_secrets
 where name in ('kowi_wa_resend','kowi_wa_ceo_email','kowi_wa_alert_from');
 if api_key is null or mailbox is null or sender is null then return; end if;
 select net.http_post(url:='https://api.resend.com/emails',
 headers:=jsonb_build_object('Authorization','Bearer '||api_key,'Content-Type','application/json',
 'Idempotency-Key','kowi-wa-guardian-'||incident.id),
 body:=jsonb_build_object('from',sender,'to',jsonb_build_array(mailbox),'subject','KOWI Data Guardian',
 'text','Comprueba el canal oficial de WhatsApp. Incidente: '||incident.reason))
 into ticket;
 update kowi_wa_guardian.incidents set request_id=ticket,last_attempt=now() where id=incident.id;
end $$;
revoke all on function kowi_wa_guardian.alert_ceo() from public,anon,authenticated,service_role;
select cron.schedule('kowi-wa-guardian-alert','*/5 * * * *','select kowi_wa_guardian.alert_ceo()');
