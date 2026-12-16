-- Pages (16.12.2026, Gari: «Sí, hazlo ahora»): mehrere persönliche Zugänge je Gruppe und Projekt. Die Regel
-- «ein Konto je Gruppe» stammt aus der ersten Seite von Bernried; der Primärschlüssel (project_id, user_id) bleibt.
-- Angewendet über den Supabase-Connector auf das Projekt von Pages (nicht über die Migrationen des Office).
alter table public.project_members drop constraint if exists project_members_project_id_audience_key;
