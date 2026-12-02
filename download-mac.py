#!/usr/bin/env python3
"""
Andol macOS DMG 高速下载器
用 GitHub 加速镜像 + 多段并发下载，支持断点续传和自动重试。
用法：
    python download-mac.py arm64
    python download-mac.py x64
"""
import os
import sys
import time
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

# 加速镜像（按顺序尝试，第一个失败自动换下一个）
MIRRORS = [
    "https://ghfast.top/",
    "https://gh-proxy.com/",
    "https://ghproxy.net/",
]
BASE = "https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7"
PARTS = 3           # 并发段数（实测 3 段最优，再高会触发镜像 429 限流）
RETRY = 5           # 每段重试次数
CHUNK = 4 * 1024 * 1024  # 每段请求大小（4MB），减少请求数


def build_urls(filename):
    origin = f"{BASE}/{filename}"
    return origin, [m + origin for m in MIRRORS]


def get_size(urls):
    """获取文件大小，依次尝试镜像"""
    for u in urls:
        try:
            req = urllib.request.Request(u, method="HEAD")
            req.add_header("User-Agent", "Mozilla/5.0")
            with urllib.request.urlopen(req, timeout=30) as r:
                size = int(r.headers.get("Content-Length", 0))
                if size > 0:
                    print(f"  大小: {size/1024/1024:.1f} MB (via {u.split('/')[2]})")
                    return size, u
        except Exception as e:
            print(f"  HEAD 失败 {u.split('/')[2]}: {e}")
    return 0, None


def fetch_range(url, start, end, dest, part_id):
    """下载一个字节区间到临时文件，返回是否成功"""
    tmp = f"{dest}.part{part_id:04d}"
    if os.path.exists(tmp) and os.path.getsize(tmp) == end - start + 1:
        return True  # 已完成（断点续传）
    for attempt in range(RETRY):
        try:
            req = urllib.request.Request(url)
            req.add_header("User-Agent", "Mozilla/5.0")
            req.add_header("Range", f"bytes={start}-{end}")
            with urllib.request.urlopen(req, timeout=60) as r, open(tmp, "wb") as f:
                while True:
                    buf = r.read(65536)
                    if not buf:
                        break
                    f.write(buf)
            if os.path.getsize(tmp) == end - start + 1:
                return True
        except Exception:
            time.sleep(1 + attempt)
    return False


def download(filename):
    origin, urls = build_urls(filename)
    print(f"下载: {filename}")
    print(f"镜像: {', '.join(u.split('/')[2] for u in urls)}")

    size, best = get_size(urls)
    if not size:
        print("无法获取文件大小，请检查网络或稍后重试")
        return False

    dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), filename)
    ranges = []
    for i, start in enumerate(range(0, size, CHUNK)):
        end = min(start + CHUNK - 1, size - 1)
        ranges.append((start, end, i))

    print(f"并发 {PARTS} 段，共 {len(ranges)} 个分块...")
    done = 0
    failed = []
    with ThreadPoolExecutor(max_workers=PARTS) as ex:
        futures = {
            ex.submit(fetch_range, best, s, e, dest, i): (s, e, i)
            for s, e, i in ranges
        }
        for fut in as_completed(futures):
            s, e, i = futures[fut]
            if fut.result():
                done += 1
            else:
                failed.append((s, e, i))
            if done % 10 == 0 or done == len(ranges):
                print(f"  进度: {done}/{len(ranges)} 段", flush=True)

    if failed:
        print(f"重试 {len(failed)} 个失败分块（换镜像）...")
        alt = [u for u in urls if u != best]
        with ThreadPoolExecutor(max_workers=PARTS) as ex:
            futures = {
                ex.submit(fetch_range, alt[j % len(alt)], s, e, dest, i): (s, e, i)
                for j, (s, e, i) in enumerate(failed)
            }
            for fut in as_completed(futures):
                if not fut.result():
                    print(f"  ! 分块 {futures[fut][2]} 最终失败")
                    return False

    # 合并
    print("合并文件...")
    with open(dest, "wb") as out:
        for s, e, i in ranges:
            tmp = f"{dest}.part{i:04d}"
            with open(tmp, "rb") as f:
                out.write(f.read())
            os.remove(tmp)

    actual = os.path.getsize(dest)
    print(f"✓ 完成: {dest} ({actual/1024/1024:.1f} MB)")
    return actual == size


if __name__ == "__main__":
    arch = sys.argv[1] if len(sys.argv) > 1 else "arm64"
    if arch not in ("arm64", "x64"):
        print("用法: python download-mac.py arm64|x64")
        sys.exit(1)
    ok = download(f"Andol-Mac-1.0.0-{arch}.dmg")
    sys.exit(0 if ok else 1)
