"""RingHub local server: serves the web app and proxies/caches the phonetones archive."""

import hashlib
import html as html_lib
import json
import mimetypes
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

BASE_REMOTE = "https://3.onj.me/phonetones/unzipped/"
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(ROOT_DIR, "data", "cache")
COVER_CACHE_DIR = os.path.join(CACHE_DIR, "covers")
os.makedirs(CACHE_DIR, exist_ok=True)
os.makedirs(COVER_CACHE_DIR, exist_ok=True)

AUDIO_EXTENSIONS = {
    ".mp3", ".ogg", ".wav", ".aac", ".m4a", ".m4r", ".flac", ".opus", ".webm", ".oga",
    ".mid", ".midi", ".amr", ".awb", ".caf", ".aiff", ".aif", ".wma", ".ra", ".rm",
    ".mmf", ".imy", ".rtx", ".ota", ".mxmf", ".xmf", ".3gp", ".3ga"
}
BROWSER_PLAYABLE = {".mp3", ".ogg", ".wav", ".aac", ".m4a", ".m4r", ".flac", ".opus", ".webm", ".oga"}

MIME_OVERRIDES = {
    ".m4r": "audio/mp4",
    ".m4a": "audio/mp4",
    ".aac": "audio/aac",
    ".ogg": "audio/ogg",
    ".oga": "audio/ogg",
    ".opus": "audio/opus",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".flac": "audio/flac",
    ".webm": "audio/webm",
    ".mid": "audio/midi",
    ".midi": "audio/midi",
    ".amr": "audio/amr",
    ".caf": "audio/x-caf",
}

MEM_CACHE: dict[str, dict] = {}


def sanitize_rel_path(raw_path: str) -> str:
    """Normalize and validate a relative path under the remote archive."""
    cleaned = urllib.parse.unquote(raw_path or "").strip().lstrip("/")
    parts = [p for p in cleaned.split("/") if p and p not in (".", "..")]
    return "/".join(parts)


def encode_remote_url(rel_path: str, is_dir: bool = False) -> str:
    """Build an encoded remote URL for a relative path."""
    if not rel_path:
        return BASE_REMOTE
    parts = [urllib.parse.quote(p, safe="") for p in rel_path.split("/") if p]
    suffix = "/" if is_dir else ""
    return BASE_REMOTE + "/".join(parts) + suffix


def parse_apache_index(page_html: str, rel_path: str) -> dict:
    """Parse Apache mod_autoindex table rows into folders and files."""
    folders = []
    files = []

    row_pattern = re.compile(
        r'<tr>.*?<a\s+href="([^"]+)"[^>]*>([^<]+)</a></td>'
        r'\s*<td[^>]*>([^<]*)</td>\s*<td[^>]*>([^<]*)</td>',
        re.IGNORECASE | re.DOTALL,
    )

    for href, label, modified, size in row_pattern.findall(page_html):
        if href.startswith("/") or href.startswith("?") or href in ("../", "./"):
            continue
        decoded_name = html_lib.unescape(urllib.parse.unquote(href)).rstrip("/")
        mod_clean = html_lib.unescape(modified).strip()
        size_clean = html_lib.unescape(size).strip()
        child_rel = f"{rel_path}/{decoded_name}".strip("/")

        if href.endswith("/"):
            folders.append({
                "name": decoded_name,
                "path": child_rel,
                "modified": "" if mod_clean == "-" else mod_clean,
            })
        else:
            _, ext = os.path.splitext(decoded_name.lower())
            if ext in AUDIO_EXTENSIONS or size_clean != "-":
                files.append({
                    "name": decoded_name,
                    "path": child_rel,
                    "ext": ext.lstrip(".") or "file",
                    "size": "" if size_clean == "-" else size_clean,
                    "modified": "" if mod_clean == "-" else mod_clean,
                    "playable": ext in BROWSER_PLAYABLE,
                    "isAudio": ext in AUDIO_EXTENSIONS,
                })

    return {
        "path": rel_path,
        "folders": folders,
        "files": files,
    }


def fetch_directory(rel_path: str) -> dict:
    """Fetch directory listing with memory + disk caching."""
    if rel_path in MEM_CACHE:
        return MEM_CACHE[rel_path]

    cache_key = hashlib.sha256(rel_path.encode("utf-8")).hexdigest()
    cache_file = os.path.join(CACHE_DIR, f"{cache_key}.json")
    if os.path.exists(cache_file):
        with open(cache_file, "r", encoding="utf-8") as f:
            data = json.load(f)
        MEM_CACHE[rel_path] = data
        return data

    url = encode_remote_url(rel_path, is_dir=bool(rel_path))
    req = urllib.request.Request(url, headers={"User-Agent": "RingHub/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8", "ignore")

    data = parse_apache_index(raw, rel_path)
    MEM_CACHE[rel_path] = data
    with open(cache_file, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def _guess_img_mime(data: bytes) -> str:
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"GIF8"):
        return "image/gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return "image/webp"
    return "image/jpeg"


def extract_cover_from_bytes(head: bytes, ext: str) -> tuple[bytes, str] | None:
    """Extract embedded cover art from MP3 (ID3v2), MP4/M4R/M4A (covr), or FLAC/OGG."""
    # 1. ID3v2 (MP3 / AAC)
    if head.startswith(b"ID3") and len(head) >= 10:
        ver = head[3]
        tag_size = (
            ((head[6] & 0x7F) << 21)
            | ((head[7] & 0x7F) << 14)
            | ((head[8] & 0x7F) << 7)
            | (head[9] & 0x7F)
        )
        pos = 10
        if head[5] & 0x40 and len(head) >= 14:
            ext_sz = int.from_bytes(head[10:14], "big")
            pos += ext_sz
        end = min(len(head), 10 + tag_size)
        while pos + 10 <= end:
            if ver == 2:
                if pos + 6 > end:
                    break
                fid = head[pos : pos + 3]
                fsz = int.from_bytes(head[pos + 3 : pos + 6], "big")
                pos += 6
            else:
                fid = head[pos : pos + 4]
                if ver == 4:
                    fsz = (
                        ((head[pos + 4] & 0x7F) << 21)
                        | ((head[pos + 5] & 0x7F) << 14)
                        | ((head[pos + 6] & 0x7F) << 7)
                        | (head[pos + 7] & 0x7F)
                    )
                else:
                    fsz = int.from_bytes(head[pos + 4 : pos + 8], "big")
                pos += 10
            if fsz <= 0 or fid == b"\x00\x00\x00\x00":
                break
            frame = head[pos : pos + fsz]
            pos += fsz
            if fid == b"APIC" and len(frame) > 4:
                enc = frame[0]
                idx = 1
                z = frame.find(b"\x00", idx)
                if z == -1:
                    continue
                mime = frame[idx:z].decode("latin1", "ignore") or "image/jpeg"
                idx = z + 2  # skip null + picture type
                if enc in (1, 2):
                    d_end = frame.find(b"\x00\x00", idx)
                    img = frame[d_end + 2 :] if d_end != -1 else frame[idx:]
                else:
                    d_end = frame.find(b"\x00", idx)
                    img = frame[d_end + 1 :] if d_end != -1 else frame[idx:]
                if img:
                    return img, (mime if "/" in mime else _guess_img_mime(img))
            elif fid == b"PIC" and len(frame) > 6:
                idx = 5
                d_end = frame.find(b"\x00", idx)
                img = frame[d_end + 1 :] if d_end != -1 else frame[idx:]
                if img:
                    return img, _guess_img_mime(img)

    # 2. MP4 / M4A / M4R (covr atom)
    if ext in (".m4a", ".m4r", ".mp4", ".3gp", ".3ga") or b"ftyp" in head[:32]:
        covr_idx = head.find(b"covr")
        if covr_idx != -1:
            data_idx = head.find(b"data", covr_idx, covr_idx + 64)
            if data_idx >= 4:
                atom_size = int.from_bytes(head[data_idx - 4 : data_idx], "big")
                payload_start = data_idx + 12  # 'data' + 4 type + 4 reserved
                payload_end = data_idx - 4 + atom_size
                if payload_start < payload_end <= len(head):
                    img = head[payload_start:payload_end]
                    return img, _guess_img_mime(img)

    # 3. FLAC METADATA_BLOCK_PICTURE
    if head.startswith(b"fLaC"):
        pos = 4
        while pos + 4 <= len(head):
            hdr = head[pos]
            is_last = bool(hdr & 0x80)
            btype = hdr & 0x7F
            bsz = int.from_bytes(head[pos + 1 : pos + 4], "big")
            pos += 4
            block = head[pos : pos + bsz]
            pos += bsz
            if btype == 6 and len(block) >= 32:
                try:
                    mlen = int.from_bytes(block[4:8], "big")
                    mime = block[8 : 8 + mlen].decode("latin1", "ignore")
                    p = 8 + mlen
                    dlen = int.from_bytes(block[p : p + 4], "big")
                    p += 4 + dlen + 16
                    ilen = int.from_bytes(block[p : p + 4], "big")
                    img = block[p + 4 : p + 4 + ilen]
                    if img:
                        return img, (mime if "/" in mime else _guess_img_mime(img))
                except Exception:
                    pass
            if is_last:
                break

    return None


def fetch_cover(rel_path: str) -> tuple[bytes, str] | None:
    """Fetch and cache embedded cover art for an audio file."""
    key = hashlib.sha256(rel_path.encode("utf-8")).hexdigest()
    img_file = os.path.join(COVER_CACHE_DIR, f"{key}.bin")
    meta_file = os.path.join(COVER_CACHE_DIR, f"{key}.meta")
    none_file = os.path.join(COVER_CACHE_DIR, f"{key}.none")

    if os.path.exists(none_file):
        return None
    if os.path.exists(img_file) and os.path.exists(meta_file):
        with open(meta_file, "r", encoding="utf-8") as mf:
            mime = mf.read().strip() or "image/jpeg"
        with open(img_file, "rb") as bf:
            return bf.read(), mime

    remote_url = encode_remote_url(rel_path, is_dir=False)
    req = urllib.request.Request(
        remote_url,
        headers={"User-Agent": "RingHub/1.0", "Range": "bytes=0-524287"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        head = resp.read()

    _, ext = os.path.splitext(rel_path.lower())
    result = extract_cover_from_bytes(head, ext)
    if not result:
        with open(none_file, "w", encoding="utf-8") as nf:
            nf.write("0")
        return None

    img, mime = result
    with open(img_file, "wb") as bf:
        bf.write(img)
    with open(meta_file, "w", encoding="utf-8") as mf:
        mf.write(mime)
    return img, mime


class RingHubHandler(SimpleHTTPRequestHandler):
    """HTTP handler serving static RingHub assets plus /api/browse and /api/audio."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, format, *args):
        # Keep console output concise
        pass

    def send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/browse":
            self.handle_browse(parsed.query)
        elif parsed.path == "/api/audio":
            self.handle_audio(parsed.query)
        elif parsed.path == "/api/cover":
            self.handle_cover(parsed.query)
        else:
            super().do_GET()

    def handle_cover(self, query: str):
        params = urllib.parse.parse_qs(query)
        rel_path = sanitize_rel_path(params.get("path", [""])[0])
        if not rel_path:
            self.send_response(404)
            self.end_headers()
            return
        try:
            res = fetch_cover(rel_path)
            if not res:
                self.send_response(404)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                return
            img, mime = res
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(img)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers()
            self.wfile.write(img)
        except Exception:
            self.send_response(404)
            self.end_headers()

    def handle_browse(self, query: str):
        params = urllib.parse.parse_qs(query)
        rel_path = sanitize_rel_path(params.get("path", [""])[0])
        try:
            data = fetch_directory(rel_path)
            self.send_json(data)
        except urllib.error.HTTPError as e:
            self.send_json({"error": f"HTTP {e.code} podczas pobierania katalogu"}, status=e.code)
        except Exception as e:
            self.send_json({"error": str(e)}, status=500)

    def handle_audio(self, query: str):
        params = urllib.parse.parse_qs(query)
        rel_path = sanitize_rel_path(params.get("path", [""])[0])
        download = params.get("download", ["0"])[0] == "1"
        if not rel_path:
            self.send_json({"error": "Brak ścieżki pliku"}, status=400)
            return

        remote_url = encode_remote_url(rel_path, is_dir=False)
        headers = {"User-Agent": "RingHub/1.0"}
        if "Range" in self.headers:
            headers["Range"] = self.headers["Range"]

        try:
            req = urllib.request.Request(remote_url, headers=headers)
            with urllib.request.urlopen(req, timeout=25) as resp:
                filename = rel_path.split("/")[-1]
                _, ext = os.path.splitext(filename.lower())
                ctype = MIME_OVERRIDES.get(ext) or mimetypes.guess_type(filename)[0] or "application/octet-stream"

                self.send_response(resp.status)
                self.send_header("Content-Type", ctype)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Accept-Ranges", "bytes")
                for h in ("Content-Length", "Content-Range"):
                    val = resp.headers.get(h)
                    if val:
                        self.send_header(h, val)
                if download:
                    safe_name = urllib.parse.quote(filename)
                    self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{safe_name}")
                self.end_headers()

                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
        except urllib.error.HTTPError as e:
            self.send_json({"error": f"HTTP {e.code} podczas strumieniowania audio"}, status=e.code)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            self.send_json({"error": str(e)}, status=500)


if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer((host, port), RingHubHandler)
    print(f"RingHub server running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()
