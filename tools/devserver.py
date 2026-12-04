#!/usr/bin/env python3
"""本地开发服务器：给所有响应加 no-store，避免浏览器缓存旧版 JS/CSS。
用法：python3 tools/devserver.py 8099
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        self.send_header('Pragma', 'no-cache')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8099
    ThreadingHTTPServer(('0.0.0.0', port), NoCacheHandler).serve_forever()
