create table public.mandarin_rooms (
 code text primary key check(code ~ '^[A-Z2-9]{5}$'),
 revision integer not null default 1,
 topic uuid not null default gen_random_uuid(),
 expires bigint not null,
 data jsonb not null
);
create index mandarin_expiry on public.mandarin_rooms(expires);
alter table public.mandarin_rooms enable row level security;
revoke all on public.mandarin_rooms from public, anon, authenticated;
grant select,insert,update,delete on public.mandarin_rooms to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('mandarin-photos','mandarin-photos',false,180000,array['image/jpeg']);

create function public.mandarin_broadcast() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 perform realtime.send(jsonb_build_object('revision',new.revision),'changed','room:'||new.topic::text,false);
 return new;
end;
$$;
revoke execute on function public.mandarin_broadcast() from public,anon,authenticated;
create trigger room_update after update of revision on public.mandarin_rooms
 for each row execute function public.mandarin_broadcast();

