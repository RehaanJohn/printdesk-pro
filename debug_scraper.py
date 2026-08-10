"""
Debug script to probe the Printables GraphQL API and MakerWorld API.
Run this directly: python debug_scraper.py
"""
import subprocess, sys
try:
    import requests
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "requests", "-q"])
    import requests

import json

PRINTABLES_GQL = "https://api.printables.com/graphql/"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Content-Type": "application/json",
    "Origin": "https://www.printables.com",
    "Referer": "https://www.printables.com/",
}

def test_printables_query(name, query, variables):
    print("\n--- Testing Printables: " + name + " ---")
    try:
        resp = requests.post(PRINTABLES_GQL, headers=HEADERS, json={"query": query, "variables": variables}, timeout=15)
        print("Status:", resp.status_code)
        data = resp.json()
        if "errors" in data:
            print("GraphQL Errors:", json.dumps(data["errors"], indent=2))
        if "data" in data:
            print("Data keys:", list((data["data"] or {}).keys()))
            # Print first item if it's a list
            for k, v in (data["data"] or {}).items():
                if isinstance(v, list) and v:
                    print("First item keys:", list(v[0].keys()))
                    break
                elif isinstance(v, dict):
                    print("Nested keys:", list(v.keys()))
                    for k2, v2 in v.items():
                        if isinstance(v2, list) and v2:
                            print("  Items[0] keys:", list(v2[0].keys()))
                            break
    except Exception as e:
        print("Exception:", e)

# Test 1: Simple prints query (trending)
test_printables_query(
    "Trending Prints",
    """query { prints(limit: 5, ordering: "-likes_count") { id name slug likesCount } }""",
    {}
)

# Test 2: PrintList query (what Home Assistant integration uses)
test_printables_query(
    "PrintList",
    """query { printList(limit: 5, ordering: "-likes_count", categoryId: null) { id name slug likesCount } }""",
    {}
)

# Test 3: Search via prints with q filter
test_printables_query(
    "Prints with q filter",
    """query SearchPrints($q: String!) { prints(limit: 5, q: $q) { id name slug likesCount } }""",
    {"q": "batman"}
)

# Test 4: searchPrints2
test_printables_query(
    "searchPrints2",
    """query SearchPrints2($query: String!) { searchPrints2(query: $query) { items { id name slug likesCount } } }""",
    {"query": "batman"}
)

# Test 5: searchPrints (no "2")
test_printables_query(
    "searchPrints",
    """query SearchPrints($q: String!) { searchPrints(q: $q) { id name slug } }""",
    {"q": "batman"}
)

# Test MakerWorld endpoints
print("\n\n=== MakerWorld Tests ===")
mw_headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Accept": "application/json",
}

mw_candidates = [
    "https://makerworld.com/api/v1/design-service/design/page?page=1&pageSize=5&orderBy=trendingScore&direction=DESC",
    "https://makerworld.com/api/v1/design-service/search?keyword=batman&page=1&pageSize=5",
    "https://makerworld.com/api/v1/model?keyword=batman&page=1&pageSize=5",
    "https://makerworld.com/api/v1/design-service/design/search?q=batman&limit=5",
    "https://api.bambulab.com/v1/design-service/design/page?page=1&pageSize=5&orderBy=trendingScore&direction=DESC",
    "https://api.bambulab.com/v1/design-service/search/design?keyword=batman&page=1&pageSize=5",
]

for url in mw_candidates:
    try:
        resp = requests.get(url, headers=mw_headers, timeout=10)
        print("\n[" + str(resp.status_code) + "] " + url)
        if resp.status_code == 200:
            data = resp.json()
            print("Top-level keys:", list(data.keys()) if isinstance(data, dict) else type(data))
    except Exception as e:
        print("\n[ERR] " + url + " -> " + str(e))
