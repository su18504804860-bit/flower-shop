import zipfile, os
from pathlib import Path
root = Path(r"C:\Users\S7766\Desktop\flower-shop")
out = root / "web-frontend-project_20242103085_苏萌.zip"
skip_dirs = {".git", "_preview", "__pycache__", "node_modules"}
n = 0
if out.exists(): out.unlink()
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for p in sorted(root.rglob("*")):
        if p == out or p.is_dir(): continue
        parts = p.relative_to(root).parts
        if any(d in skip_dirs for d in parts): continue
        if p.name.startswith("~$"): continue
        z.write(p, Path("web-frontend-project_20242103085_苏萌") / p.relative_to(root))
        n += 1
print("files", n, "MB", round(out.stat().st_size/1048576, 2))
