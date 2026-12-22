-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users can read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

-- First confirmed account becomes the admin
create or replace function public.grant_first_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null then
    perform pg_advisory_xact_lock(hashtext('grant_first_admin'));
    if not exists (select 1 from public.user_roles where role = 'admin') then
      insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict (user_id, role) do nothing;
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_first_admin() from public, anon, authenticated;

create trigger on_auth_user_created_grant_first_admin
after insert on auth.users
for each row execute function public.grant_first_admin();

create trigger on_auth_user_confirmed_grant_first_admin
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function public.grant_first_admin();

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Services
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'healthcare' check (category in ('healthcare', 'grooming', 'wellness')),
  summary text not null default '',
  description text not null default '',
  duration text,
  price_label text,
  icon text not null default 'heart',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_sort_idx on public.services (sort_order, id);
grant select on public.services to anon;
grant select, insert, update, delete on public.services to authenticated;
grant all on public.services to service_role;
alter table public.services enable row level security;
create policy "Visitors read published services" on public.services
  for select to anon using (is_published);
create policy "Signed-in read published services, admins read all" on public.services
  for select to authenticated using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add services" on public.services
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit services" on public.services
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete services" on public.services
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- Vets
create table public.vets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text not null default '',
  specialty text not null default '',
  bio text not null default '',
  photo_url text,
  years_experience integer,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vets_sort_idx on public.vets (sort_order, id);
grant select on public.vets to anon;
grant select, insert, update, delete on public.vets to authenticated;
grant all on public.vets to service_role;
alter table public.vets enable row level security;
create policy "Visitors read published vets" on public.vets
  for select to anon using (is_published);
create policy "Signed-in read published vets, admins read all" on public.vets
  for select to authenticated using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add vets" on public.vets
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit vets" on public.vets
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete vets" on public.vets
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create trigger vets_set_updated_at before update on public.vets
  for each row execute function public.set_updated_at();

-- Clinic details (single row)
create table public.site_settings (
  id boolean primary key default true check (id),
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  hours_weekdays text not null default '',
  hours_saturday text not null default '',
  hours_sunday text not null default '',
  emergency_note text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon;
grant select, update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Anyone reads clinic details" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins edit clinic details" on public.site_settings
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Appointment requests
create table public.appointment_requests (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null,
  owner_email text not null,
  owner_phone text not null,
  pet_name text not null,
  pet_species text not null,
  pet_breed text,
  pet_age text,
  pet_sex text,
  service_name text,
  vet_name text,
  preferred_date date,
  preferred_time text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'completed', 'cancelled')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index appointment_requests_created_idx on public.appointment_requests (created_at desc, id);
create index appointment_requests_status_idx on public.appointment_requests (status, created_at desc);
grant select, update, delete on public.appointment_requests to authenticated;
grant all on public.appointment_requests to service_role;
alter table public.appointment_requests enable row level security;
create policy "Admins read appointment requests" on public.appointment_requests
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update appointment requests" on public.appointment_requests
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete appointment requests" on public.appointment_requests
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create trigger appointment_requests_set_updated_at before update on public.appointment_requests
  for each row execute function public.set_updated_at();

-- Contact messages
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages (created_at desc, id);
grant select, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "Admins read contact messages" on public.contact_messages
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update contact messages" on public.contact_messages
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete contact messages" on public.contact_messages
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Sample content
insert into public.site_settings (id, phone, email, address, hours_weekdays, hours_saturday, hours_sunday, emergency_note) values
  (true, '+91 98765 43210', 'care@pawhaven.example', '12 Garden Lane, Your City', '9:00 am – 7:00 pm', '9:00 am – 5:00 pm', '10:00 am – 2:00 pm', 'For urgent concerns during opening hours, please call us directly.');

insert into public.services (name, category, summary, description, duration, icon, sort_order) values
  ('Wellness Check-ups', 'healthcare', 'A gentle nose-to-tail examination to keep your pet in good health.', 'A thorough physical examination covering weight, teeth, skin, coat, heart and joints, with time to talk through any questions about your pet''s day-to-day care.', '30 min', 'stethoscope', 10),
  ('Vaccinations', 'healthcare', 'Core and lifestyle vaccines on a schedule that suits your pet.', 'We plan vaccinations around your pet''s age, health and lifestyle, and keep a clear record so you always know what is due next.', '20 min', 'syringe', 20),
  ('Dental Care', 'healthcare', 'Cleaning and oral health checks for comfortable, healthy mouths.', 'Dental examinations, cleaning and guidance on home care to help prevent discomfort and keep teeth and gums healthy.', '45 min', 'smile', 30),
  ('Diagnostics & Surgery', 'healthcare', 'Careful diagnostics and surgical care from an experienced team.', 'From routine procedures to more involved surgery, we explain every step beforehand and stay in touch with you throughout your pet''s recovery.', 'By consultation', 'activity', 40),
  ('Bath & Brush', 'grooming', 'A calm, thorough wash, dry and brush-out.', 'A warm bath with coat-appropriate products, a gentle dry and a full brush-out that leaves your pet clean and comfortable.', '45 min', 'bath', 50),
  ('Full Groom & Styling', 'grooming', 'Bath, trim and finishing touches tailored to breed and coat.', 'A complete groom including bath, haircut, tidy-up of paws and face, and a finish that suits your pet''s breed and your preferences.', '90 min', 'scissors', 60),
  ('Nail & Ear Care', 'grooming', 'Quick, gentle nail trims and ear cleaning.', 'Regular nail trimming and ear cleaning help prevent discomfort. Our groomers work patiently, especially with nervous pets.', '15 min', 'paw', 70),
  ('Nutrition Guidance', 'wellness', 'Practical feeding plans for every life stage.', 'We look at your pet''s age, weight and activity to recommend a balanced diet and realistic feeding routine.', '30 min', 'apple', 80),
  ('Senior Pet Care', 'wellness', 'Extra attention for comfort and mobility in later years.', 'Regular check-ins focused on mobility, comfort and quality of life, so older pets can stay happy and active for longer.', '40 min', 'heart', 90),
  ('Behaviour Consultations', 'wellness', 'Supportive advice for anxious or unsettled pets.', 'We help you understand what your pet is telling you and build simple, kind routines that reduce stress at home.', '45 min', 'sparkles', 100);

insert into public.vets (name, title, specialty, bio, photo_url, years_experience, sort_order) values
  ('Dr. Ananya Rao', 'Lead Veterinarian', 'General practice & preventive care', 'Ananya believes good medicine starts with listening. She takes time to understand each pet''s routine before recommending care.', '/vets/ananya-rao.jpg', 12, 10),
  ('Dr. Marcus Bell', 'Veterinary Surgeon', 'Soft tissue surgery & dentistry', 'Marcus is known for his calm manner and clear explanations, helping owners feel confident before and after procedures.', '/vets/marcus-bell.jpg', 9, 20),
  ('Dr. Leila Haddad', 'Veterinarian', 'Feline medicine & senior pets', 'Leila has a special interest in cats and older pets, and in making clinic visits as low-stress as possible.', '/vets/leila-haddad.jpg', 7, 30),
  ('Dr. Kenji Mori', 'Veterinarian', 'Nutrition & behaviour', 'Kenji combines nutrition and behaviour advice to help pets feel their best at home, not just at the clinic.', '/vets/kenji-mori.jpg', 5, 40);
