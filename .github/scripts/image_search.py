"""Download openly licensed reference images into RefImages/<search>/."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

MAX_LIMIT = 30
MAX_BYTES = 8 * 1024 * 1024
AGENT = "MdlTrace-ImageSearch/1.0 (https://github.com/rtischeduler/MdlTrace)"


def fetch(url, cap=MAX_BYTES):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                data = res.read(cap + 1)
            break
        except urllib.error.HTTPError as err:
            if err.code != 429 or attempt == 2:
                raise
            time.sleep(10 * (attempt + 1))
    if len(data) > cap:
        raise ValueError("file too large")
    return data


def api(base, **params):
    return json.loads(fetch(base + "?" + urllib.parse.urlencode(params)))


def commons(query):
    data = api("https://commons.wikimedia.org/w/api.php",
               action="query", format="json", generator="search",
               gsrsearch=query + " filetype:bitmap", gsrnamespace=6, gsrlimit=50,
               prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=1280)
    pages = data.get("query", {}).get("pages", {}).values()
    for page in sorted(pages, key=lambda p: p.get("index", 0)):
        info = page["imageinfo"][0]
        meta = info.get("extmetadata", {})
        yield {
            "url": info.get("thumburl") or info["url"],
            "page": info["descriptionurl"],
            "author": re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")),
            "license": meta.get("LicenseShortName", {}).get("value", ""),
        }


def openverse(query):
    # Anonymous requests are limited to 20 results per page.
    data = api("https://api.openverse.org/v1/images/", q=query, page_size=20)
    for item in data.get("results", []):
        yield {
            "url": item["url"],
            "page": item.get("foreign_landing_url") or item["url"],
            "author": item.get("creator") or "",
            "license": f"{item.get('license', '')} {item.get('license_version') or ''}".strip(),
        }


def google(query):
    """Google Images results through serper.dev (needs SERPER_API_KEY)."""
    req = urllib.request.Request(
        "https://google.serper.dev/images",
        data=json.dumps({"q": query, "num": 40}).encode(),
        headers={"X-API-KEY": os.environ["SERPER_API_KEY"],
                 "Content-Type": "application/json", "User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    for item in data.get("images", []):
        yield {
            "url": item["imageUrl"],
            "key": item["imageUrl"],
            "page": item.get("link") or item["imageUrl"],
            "author": item.get("source") or "",
            "license": "license unknown",
        }


def extension(data):
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def candidates(query):
    """Google first; otherwise alternate between the two free sources."""
    if os.environ.get("SERPER_API_KEY"):
        try:
            results = list(google(query))
            if results:
                yield from results
                return
            print("::warning::Google search returned nothing, using free sources.")
        except Exception as err:
            print(f"::warning::Google search failed, using free sources: {err}")
    else:
        print("::warning::No SERPER_API_KEY secret, so only free sources are searched.")
    lists = []
    for source in (openverse, commons):
        try:
            lists.append(list(source(query)))
        except Exception as err:
            print(f"::warning::{source.__name__} search failed: {err}")
    for i in range(max(map(len, lists), default=0)):
        for results in lists:
            if i < len(results):
                yield results[i]


def main():
    query = " ".join(os.environ.get("QUERY", "").split())
    folder_name = re.sub(r"[^\w \-]", "", query).strip()[:60]
    if not folder_name:
        sys.exit("Enter a search with at least one letter or number.")
    try:
        limit = int(os.environ.get("LIMIT") or 10)
    except ValueError:
        sys.exit("Limit must be a whole number.")
    limit = max(1, min(limit, MAX_LIMIT))

    folder = os.path.join("RefImages", folder_name)
    os.makedirs(folder, exist_ok=True)
    credits = os.path.join(folder, "SOURCES.md")
    old = ""
    if os.path.exists(credits):
        with open(credits, encoding="utf-8") as f:
            old = f.read()

    number = max((int(m.group(1)) for n in os.listdir(folder)
                  if (m := re.match(r"(\d+)\.", n))), default=0)
    lines = []
    for item in candidates(query):
        if len(lines) >= limit:
            break
        key = item.get("key", item["page"])
        if f"<{key}>" in old or any(f"<{key}>" in l for l in lines):
            continue
        try:
            time.sleep(1)  # stay within the image hosts' rate limits
            data = fetch(item["url"])
            ext = extension(data)
            if not ext:
                continue
        except Exception as err:
            print(f"::warning::Skipped {item['url']}: {err}")
            continue
        number += 1
        name = f"{number:03d}.{ext}"
        with open(os.path.join(folder, name), "wb") as f:
            f.write(data)
        author = " ".join(item["author"].split()) or "unknown"
        lines.append(f"- {name}: {author}, {item['license'] or 'see source'}, <{item['page']}>"
                     + (f", image <{key}>" if key != item["page"] else "") + "\n")

    if not lines:
        if not os.listdir(folder):
            os.rmdir(folder)
        print("::error::No new images saved. See the warnings on this run.")
        sys.exit("No new images found. Try simpler or different words.")

    with open(credits, "a", encoding="utf-8") as f:
        if not old:
            f.write(f"# {query}\n\n")
        f.writelines(lines)

    message = f"Saved {len(lines)} of {limit} requested images to {folder}"
    print(f"::notice::{message}")
    if summary := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary, "a", encoding="utf-8") as f:
            f.write(message + "\n")


if __name__ == "__main__":
    main()
