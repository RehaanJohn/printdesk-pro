import subprocess
import sys

try:
    import requests
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "requests", "-q"])
    import requests

import json
import argparse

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


def fetch_printables_trending(limit=15):
    query = """
    query GetTrendingPrints($limit: Int!) {
      prints(limit: $limit, ordering: "-likes_count") {
        id name slug likesCount downloadCount
      }
    }
    """
    try:
        resp = requests.post(
            PRINTABLES_GQL,
            headers=PRINTABLES_HEADERS,
            json={"query": query, "variables": {"limit": limit}},
            timeout=15,
        )
        if resp.status_code != 200:
            print("[Printables Trending] HTTP " + str(resp.status_code), file=sys.stderr)
            return []
        data = resp.json()
        items = (data.get("data") or {}).get("prints") or []
        return [build_printables_item(i, "") for i in items]
    except Exception as e:
        print("[Printables Trending Error] " + str(e), file=sys.stderr)
        return []


def fetch_printables_search(topic, limit=15):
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
        resp = requests.post(
            PRINTABLES_GQL,
            headers=PRINTABLES_HEADERS,
            json={"query": query, "variables": {"q": topic, "limit": limit, "offset": 0}},
            timeout=15,
        )
        if resp.status_code != 200:
            print("[Printables Search] HTTP " + str(resp.status_code) + ": " + resp.text[:200], file=sys.stderr)
            return []
        data = resp.json()
        if "errors" in data:
            print("[Printables Search] GraphQL errors: " + str(data["errors"]), file=sys.stderr)
            return []
        sp2 = (data.get("data") or {}).get("searchPrints2") or {}
        items = sp2.get("items") or []
        return [build_printables_item(i, topic) for i in items]
    except Exception as e:
        print("[Printables Search Error] " + str(e), file=sys.stderr)
        return []


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Scrape 3D models from Printables")
    parser.add_argument("--topic", type=str, default="", help="Topic keyword to search for")
    args = parser.parse_args()

    topic = args.topic.strip()

    if topic:
        results = fetch_printables_search(topic, limit=20)
    else:
        results = fetch_printables_trending(limit=20)

    print(json.dumps(results))
