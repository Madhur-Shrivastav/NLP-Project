from io import BytesIO
from pathlib import Path
import fitz
from docx import Document as DocxDocument


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt"}


def extract_pages(filename: str, content: bytes) -> list[dict]:
    """
    Return text units with page_number. TXT and DOCX are treated as one unit.
    PDF pages retain their original page numbers (1-based).
    """
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError("Unsupported file type. Upload PDF, DOCX, or TXT.")

    if extension == ".pdf":
        pages = []
        with fitz.open(stream=content, filetype="pdf") as pdf:
            for index, page in enumerate(pdf):
                text = page.get_text("text").strip()
                if text:
                    pages.append({"page_number": index + 1, "text": text})
        if not pages:
            raise ValueError("No extractable text found in this PDF. It may be scanned; OCR is not enabled yet.")
        return pages

    if extension == ".docx":
        doc = DocxDocument(BytesIO(content))
        text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        if not text.strip():
            raise ValueError("No text found in this DOCX file.")
        return [{"page_number": None, "text": text}]

    text = content.decode("utf-8-sig", errors="replace").strip()
    if not text:
        raise ValueError("The TXT file is empty.")
    return [{"page_number": None, "text": text}]
