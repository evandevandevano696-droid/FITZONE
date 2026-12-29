drop policy if exists "Customers can send messages in their own open conversations"
on public.chat_messages;

create policy "Customers can send messages in their own open conversations"
on public.chat_messages
for insert
to authenticated
with check (
    sender_id = (select auth.uid())
    and exists (
        select 1
        from public.chat_conversations as conversation
        where conversation.id = chat_messages.conversation_id
          and conversation.user_id = (select auth.uid())
          and conversation.status is distinct from 'closed'
    )
);

drop policy if exists "Senders and admins can edit chat messages"
on public.chat_messages;

create policy "Senders and admins can edit chat messages"
on public.chat_messages
for update
to authenticated
using (
    (select public.is_admin()) is true
    or (
        sender_id = (select auth.uid())
        and exists (
            select 1
            from public.chat_conversations as conversation
            where conversation.id = chat_messages.conversation_id
              and conversation.user_id = (select auth.uid())
              and conversation.status is distinct from 'closed'
        )
    )
)
with check (
    (select public.is_admin()) is true
    or (
        sender_id = (select auth.uid())
        and exists (
            select 1
            from public.chat_conversations as conversation
            where conversation.id = chat_messages.conversation_id
              and conversation.user_id = (select auth.uid())
              and conversation.status is distinct from 'closed'
        )
    )
);

drop policy if exists "Senders and admins can delete chat messages"
on public.chat_messages;

grant delete on table public.chat_messages to authenticated;

create policy "Senders and admins can delete chat messages"
on public.chat_messages
for delete
to authenticated
using (
    sender_id = (select auth.uid())
    and (
        (select public.is_admin()) is true
        or exists (
            select 1
            from public.chat_conversations as conversation
            where conversation.id = chat_messages.conversation_id
              and conversation.user_id = (select auth.uid())
              and conversation.status is distinct from 'closed'
        )
    )
);
