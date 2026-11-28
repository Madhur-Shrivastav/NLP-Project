-- Run this script in Supabase SQL Editor.
-- The GTE-small model produces 384-dimensional embeddings.

create extension if not exists vector with schema extensions;

create table if not exists public.documents (
    id uuid primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    filename text not null,
    storage_path text not null,
    mime_type text,
    status text not null default 'processing'
        check (status in ('processing', 'ready', 'failed')),
    page_count integer,
    created_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
    id bigint generated always as identity primary key,
    document_id uuid not null references public.documents(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    content text not null,
    page_number integer,
    chunk_index integer not null,
    embedding extensions.vector(384) not null,
    created_at timestamptz not null default now()
);

create index if not exists documents_user_id_idx
    on public.documents(user_id);

create index if not exists chunks_document_id_idx
    on public.document_chunks(document_id);

create index if not exists chunks_user_id_idx
    on public.document_chunks(user_id);

-- Cosine distance index. For small datasets exact search may be sufficient;
-- this index becomes useful as the chunk table grows.
create index if not exists document_chunks_embedding_hnsw_idx
    on public.document_chunks
    using hnsw (embedding extensions.vector_cosine_ops);

-- Backend uses the Supabase service-role key and independently filters every
-- query by the authenticated user's UUID. RLS also protects direct client access.
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

create policy "Users can read their own documents"
on public.documents for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can read their own chunks"
on public.document_chunks for select
to authenticated
using (auth.uid() = user_id);

-- Private bucket. Create this bucket in Storage with name "documents".
-- Backend uploads/deletes using the service-role key.

create or replace function public.match_document_chunks(
    query_embedding extensions.vector(384),
    match_count int,
    filter_user_id uuid,
    filter_document_ids uuid[] default null
)
returns table (
    chunk_id bigint,
    document_id uuid,
    content text,
    page_number integer,
    filename text,
    similarity float
)
language sql
stable
as $$
    select
        c.id as chunk_id,
        c.document_id,
        c.content,
        c.page_number,
        d.filename,
        1 - (c.embedding <=> query_embedding) as similarity
    from public.document_chunks c
    join public.documents d on d.id = c.document_id
    where c.user_id = filter_user_id
      and d.user_id = filter_user_id
      and d.status = 'ready'
      and (
          filter_document_ids is null
          or c.document_id = any(filter_document_ids)
      )
    order by c.embedding <=> query_embedding
    limit greatest(match_count, 1);
$$;

grant execute on function public.match_document_chunks(
    extensions.vector, int, uuid, uuid[]
) to service_role;
