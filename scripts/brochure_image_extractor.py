"""
Bulk brochure image extractor.
For every project with a brochure URL but no images:
  1. Download the PDF (Google Drive or direct URL)
  2. Extract the 4 best images via PyMuPDF (largest image area per page)
  3. Upload to Supabase Storage  property-images/{project_id or rera_slug}/
  4. Update unified_data_DataType_Raghu.images for all rows with that rera_number
After all projects processed, refreshes the materialized view.
"""

import os, re, sys, time, uuid, tempfile, warnings, traceback
import requests
import fitz  # PyMuPDF

warnings.filterwarnings("ignore")
sys.stdout.reconfigure(line_buffering=True)  # flush every line

from supabase import create_client

SUPABASE_URL = "https://ihraowxbduhlichzszgk.supabase.co"
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlocmFvd3hiZHVobGljaHpzemdrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0OTkwNTk5MSwiZXhwIjoyMDY1NDgxOTkxfQ.GzgDfEJVGv1kDXdSUYO1Udpo3JXQtWs2zkRJiO7pG0Q")

supabase = create_client(SUPABASE_URL, SERVICE_KEY)
BUCKET = "property-images"
BASE_TABLE = "unified_data_DataType_Raghu"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; RelaiBot/1.0)"}


# ─── helpers ─────────────────────────────────────────────────────────────────

def gdrive_direct_url(share_url: str) -> str:
    """Convert Google Drive share URL to direct download URL."""
    m = re.search(r'/d/([^/]+)', share_url)
    if m:
        fid = m.group(1)
        return f"https://drive.usercontent.google.com/download?id={fid}&export=download&authuser=0&confirm=t"
    return share_url


def download_pdf(url: str, timeout: int = 60):
    """Download PDF bytes, handling Google Drive confirmation pages."""
    try:
        if "drive.google.com" in url:
            url = gdrive_direct_url(url)

        sess = requests.Session()
        sess.headers.update(HEADERS)
        r = sess.get(url, timeout=timeout, allow_redirects=True, stream=True)

        # Google sometimes returns an HTML confirmation page for large files
        ct = r.headers.get("content-type", "")
        if "text/html" in ct:
            # Try to extract confirm token
            token_m = re.search(r'confirm=([0-9A-Za-z_\-]+)', r.text)
            if token_m:
                confirm = token_m.group(1)
                r = sess.get(url + f"&confirm={confirm}", timeout=timeout, stream=True)

        if r.status_code != 200:
            return None

        data = b""
        for chunk in r.iter_content(chunk_size=1024 * 256):
            data += chunk
            if len(data) > 50 * 1024 * 1024:  # 50 MB cap
                break

        # Verify it's a PDF
        if not data.startswith(b"%PDF"):
            return None

        return data
    except Exception as e:
        print(f"    download error: {e}")
        return None


def _image_color_std(data: bytes) -> float:
    """Return mean per-channel std deviation of an image (higher = more visual variety)."""
    try:
        from PIL import Image
        import io, statistics
        img = Image.open(io.BytesIO(data)).convert("RGB").resize((64, 64))
        pixels = list(img.getdata())
        r = [p[0] for p in pixels]
        g = [p[1] for p in pixels]
        b = [p[2] for p in pixels]
        return (statistics.stdev(r) + statistics.stdev(g) + statistics.stdev(b)) / 3
    except Exception:
        return 999  # assume ok if PIL fails


def extract_best_images(pdf_bytes, n=4):
    """
    Return up to n (image_bytes, ext) tuples.
    Filters:
    - Skip pages with > 120 chars of text (branding/info slides)
    - Skip images < 20 KB, < 300px wide, < 200px tall, aspect ratio > 4
    - Skip images with low color variance (solid-color backgrounds, dark covers)
    Ranks remaining candidates by byte size descending.
    """
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception:
        return []

    # Build set of page numbers that are text-heavy (branding/info pages)
    text_heavy_pages = set()
    for page_num in range(len(doc)):
        text = doc[page_num].get_text().strip()
        if len(text) > 120:
            text_heavy_pages.add(page_num)

    candidates = []

    for page_num in range(len(doc)):
        if page_num in text_heavy_pages:
            continue
        page = doc[page_num]
        img_list = page.get_images(full=True)
        for img in img_list:
            xref = img[0]
            try:
                base = doc.extract_image(xref)
                sz = len(base["image"])
                w, h = base.get("width", 0), base.get("height", 0)
                if sz < 20_000 or w < 300 or h < 200:
                    continue
                ratio = max(w, h) / max(min(w, h), 1)
                if ratio > 4:
                    continue
                # Skip low-variance images (solid backgrounds, dark/light covers)
                std = _image_color_std(base["image"])
                if std < 28:
                    continue
                candidates.append((sz, page_num, xref, base["ext"], base["image"]))
            except Exception:
                continue

    if not candidates:
        # Fallback: relax text filter, keep color filter
        for page_num in range(len(doc)):
            page = doc[page_num]
            for img in page.get_images(full=True):
                xref = img[0]
                try:
                    base = doc.extract_image(xref)
                    sz = len(base["image"])
                    w, h = base.get("width", 0), base.get("height", 0)
                    if sz < 20_000 or w < 300 or h < 200:
                        continue
                    if max(w, h) / max(min(w, h), 1) > 4:
                        continue
                    std = _image_color_std(base["image"])
                    if std < 28:
                        continue
                    candidates.append((sz, page_num, xref, base["ext"], base["image"]))
                except Exception:
                    continue

    if not candidates:
        return []

    # Deduplicate by xref, keep largest per xref
    seen_xref = {}
    for sz, pn, xref, ext, data in candidates:
        if xref not in seen_xref or sz > seen_xref[xref][0]:
            seen_xref[xref] = (sz, pn, ext, data)

    sorted_imgs = sorted(seen_xref.values(), key=lambda x: -x[0])
    return [(data, ext) for _, _, ext, data in sorted_imgs[:n]]


def rera_to_slug(rera: str) -> str:
    return re.sub(r'[^a-z0-9]', '_', rera.lower())[:40]


def compress_image(data: bytes, ext: str, max_kb: int = 800) -> tuple:
    """Compress image to stay under max_kb using PIL if needed."""
    if len(data) <= max_kb * 1024:
        return data, ext
    try:
        from PIL import Image
        import io
        img = Image.open(io.BytesIO(data)).convert("RGB")
        # Resize if very large
        w, h = img.size
        if w > 1600:
            img = img.resize((1600, int(h * 1600 / w)), Image.LANCZOS)
        buf = io.BytesIO()
        quality = 85
        while quality >= 40:
            buf.seek(0); buf.truncate()
            img.save(buf, format="JPEG", quality=quality, optimize=True)
            if buf.tell() <= max_kb * 1024:
                break
            quality -= 15
        return buf.getvalue(), "jpeg"
    except Exception:
        return data, ext


def upload_images(folder, images):
    """Upload image bytes to Supabase Storage, return public URLs."""
    urls = []
    for i, (data, ext) in enumerate(images):
        data, ext = compress_image(data, ext)
        path = f"{folder}/{i}.{ext}"
        try:
            supabase.storage.from_(BUCKET).upload(
                path, data,
                {"content-type": f"image/{ext}", "upsert": "true"}
            )
            urls.append(f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET}/{path}")
        except Exception as e:
            print(f"    upload error [{path}]: {e}")
    return urls


def update_db_images(rera_number: str, urls: list[str]) -> int:
    """Set images on all rows with this rera_number. Returns rows updated."""
    try:
        resp = (supabase.table(BASE_TABLE)
                .update({"images": urls})
                .eq("rera_number", rera_number)
                .execute())
        return len(resp.data) if resp.data else 0
    except Exception as e:
        print(f"    db update error: {e}")
        return 0


# ─── main ─────────────────────────────────────────────────────────────────────

def fetch_projects():
    """Return list of projects that need images."""
    resp = (supabase.table(BASE_TABLE)
            .select("id, rera_number, projectname, projectbrochure")
            .not_.is_("projectbrochure", "null")
            .neq("projectbrochure", "")
            .neq("projectbrochure", "0")
            .ilike("projectbrochure", "http%")
            .is_("images", "null")
            .execute())

    seen = {}
    for row in (resp.data or []):
        rn = row["rera_number"]
        if rn not in seen:
            seen[rn] = row
    return list(seen.values())


def main():
    projects = fetch_projects()
    total = len(projects)
    print(f"📋 Found {total} projects needing images\n")

    success, skipped, failed = 0, 0, 0
    log_path = "/tmp/brochure_extraction.log"

    with open(log_path, "w") as log:
        for i, proj in enumerate(projects, 1):
            rera = proj["rera_number"]
            name = proj["projectname"]
            brochure_url = proj["projectbrochure"]
            folder = rera_to_slug(rera)

            print(f"[{i}/{total}] {name} ({rera})")

            try:
                # 1. Download PDF
                pdf_bytes = download_pdf(brochure_url)
                if not pdf_bytes:
                    print(f"    ⚠ Could not download PDF")
                    log.write(f"SKIP\t{rera}\t{name}\tdownload_failed\n")
                    skipped += 1
                    continue

                # 2. Extract images
                images = extract_best_images(pdf_bytes)
                if not images:
                    print(f"    ⚠ No usable images in PDF")
                    log.write(f"SKIP\t{rera}\t{name}\tno_images\n")
                    skipped += 1
                    continue

                # 3. Upload
                urls = upload_images(folder, images)
                if not urls:
                    print(f"    ⚠ Upload failed")
                    log.write(f"FAIL\t{rera}\t{name}\tupload_failed\n")
                    failed += 1
                    continue

                # 4. Update DB
                rows_updated = update_db_images(rera, urls)
                print(f"    ✅ {len(urls)} images → {rows_updated} rows updated")
                log.write(f"OK\t{rera}\t{name}\t{len(urls)}_images\t{rows_updated}_rows\n")
                success += 1

            except Exception as e:
                print(f"    ❌ Unexpected error: {e}")
                traceback.print_exc()
                log.write(f"ERROR\t{rera}\t{name}\t{e}\n")
                failed += 1

            # Brief pause to avoid hammering Drive
            time.sleep(0.5)

        # Refresh MV
        print("\n🔄 Refreshing materialized view...")
        try:
            supabase.rpc("refresh_mv", {}).execute()
        except Exception:
            # Direct SQL fallback via postgrest rpc not available; log it
            print("    ℹ MV refresh via RPC not available — refresh manually if needed")

    print(f"\n{'='*50}")
    print(f"✅ Success : {success}")
    print(f"⚠  Skipped : {skipped}")
    print(f"❌ Failed  : {failed}")
    print(f"📄 Log     : {log_path}")


if __name__ == "__main__":
    main()
