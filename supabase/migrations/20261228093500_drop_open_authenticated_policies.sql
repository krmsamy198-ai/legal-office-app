-- قصر الوصول على مالك السجل: حذف السياسات المفتوحة التي كانت تُبطل سياسة owner_all
-- (سياسات RLS المتساهلة تُجمع بـ OR). تبقى owner_all: office_id = auth.uid().
drop policy if exists auth_all_cases on public.cases;
drop policy if exists auth_all_clients on public.clients;
drop policy if exists auth_all_expenses on public.expenses;
drop policy if exists auth_all_messages_log on public.messages_log;
drop policy if exists auth_all_payments on public.payments;
drop policy if exists auth_all_sessions on public.sessions;
drop policy if exists auth_all_tasks on public.tasks;
