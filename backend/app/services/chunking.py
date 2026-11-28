from app.config import settings


def split_text(text: str) -> list[str]:
    """Character-based chunking with overlap; preserves sentence text."""
    text = " ".join(text.split())
    size = settings.chunk_size
    overlap = settings.chunk_overlap

    if not text:
        return []
    if overlap >= size:
        raise ValueError("CHUNK_OVERLAP must be smaller than CHUNK_SIZE.")

    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))

        # Prefer ending at a word boundary.
        if end < len(text):
            boundary = text.rfind(" ", start, end)
            percentage_of_chunk_to_keep = 0.65
            if boundary > start + int(size * percentage_of_chunk_to_keep):
                end = boundary

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break
        start = max(end - overlap, start + 1)

    return chunks


def chunk_pages(pages: list[dict]) -> list[dict]:
    output = []
    for page in pages:
        for index, chunk in enumerate(split_text(page["text"])):
            output.append({
                "content": chunk,
                "page_number": page.get("page_number"),
                "chunk_index": index,
            })
    return output
