import json
import sys
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

try:
    import requests as req
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "requests", "-q"])
    import requests as req

PRINTABLES_GQL = "https://api.printables.com/graphql/"
PRINTABLES_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Content-Type": "application/json",
    "Origin": "https://www.printables.com",
    "Referer": "https://www.printables.com/",
}


def build_printables_item(item, topic):
    model_id = str(item.get("id", ""))
    slug = item.get("slug", "")
    return {
        "platform": "Printables",
        "external_id": model_id,
        "title": item.get("name", "Untitled"),
        "creator": "Printables",
        "model_url": "https://www.printables.com/model/" + model_id + ("-" + slug if slug else ""),
        "image_url": "",
        "likes_count": item.get("likesCount", 0) or 0,
        "downloads_count": item.get("downloadCount", 0) or 0,
        "posted_to_ig": False,
        "topic": topic,
    }


def fetch_printables_trending(limit=20):
    query = """
    query GetTrendingPrints($limit: Int!) {
      prints(limit: $limit, ordering: "-likes_count") {
        id name slug likesCount downloadCount
      }
    }
    """
    try:
        resp = req.post(
            PRINTABLES_GQL,
            headers=PRINTABLES_HEADERS,
            json={"query": query, "variables": {"limit": limit}},
            timeout=15,
        )
        if resp.status_code != 200:
            return []
        data = resp.json()
        items = (data.get("data") or {}).get("prints") or []
        return [build_printables_item(i, "") for i in items]
    except Exception as e:
        print("[Printables Trending Error] " + str(e), file=sys.stderr)
        return []


def fetch_printables_search(topic, limit=20):
    query = """
    query SearchPrints($q: String!, $limit: Int!, $offset: Int) {
      searchPrints2(query: $q, limit: $limit, offset: $offset) {
        items {
          id
          name
          slug
          likesCount
          downloadCount
        }
      }
    }
    """
    try:
        resp = req.post(
            PRINTABLES_GQL,
            headers=PRINTABLES_HEADERS,
            json={"query": query, "variables": {"q": topic, "limit": limit, "offset": 0}},
            timeout=15,
        )
        if resp.status_code != 200:
            return []
        data = resp.json()
        if "errors" in data:
            return []
        sp2 = (data.get("data") or {}).get("searchPrints2") or {}
        items = sp2.get("items") or []
        return [build_printables_item(i, topic) for i in items]
    except Exception as e:
        print("[Printables Search Error] " + str(e), file=sys.stderr)
        return []


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            parsed = urlparse(self.path)
            params = parse_qs(parsed.query)
            topic = (params.get("topic") or [""])[0].strip()

            if topic:
                models = fetch_printables_search(topic, limit=20)
            else:
                models = fetch_printables_trending(limit=20)

            body = json.dumps({
                "message": "Successfully scraped " + str(len(models)) + " models!",
                "count": len(models),
                "models": models,
            }).encode("utf-8")

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except Exception as e:
            error_body = json.dumps({"error": "Internal Server Error", "details": str(e)}).encode("utf-8")
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(error_body)))
            self.end_headers()
            self.wfile.write(error_body)

    def log_message(self, format, *args):
        pass  # suppress default access logs
