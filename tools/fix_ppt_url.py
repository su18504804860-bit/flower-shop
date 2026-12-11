# -*- coding: utf-8 -*-
"""把在线地址回填进答辩 PPT（保留原格式）"""
from pathlib import Path
from pptx import Presentation

P = Path(r'C:\Users\S7766\Desktop\flower-shop\deliverables\Web 前端大作业答辩_20242103085_苏萌.pptx')
prs = Presentation(str(P))

REPL = {
    '在线地址：待部署后补充（GitHub Pages / Netlify）': '在线地址：su18504804860-bit.github.io/flower-shop',
    '在线地址：待部署后补充  ·  源码：flower-shop 目录（118 文件）': '在线地址：su18504804860-bit.github.io/flower-shop',
    '在线地址：待部署后补充  ·  源码：flower-shop 目录（14 页）': '在线地址：su18504804860-bit.github.io/flower-shop',
}

hits = 0
for slide in prs.slides:
    for shape in slide.shapes:
        if not shape.has_text_frame:
            continue
        for para in shape.text_frame.paragraphs:
            txt = ''.join(r.text for r in para.runs)
            for old, new in REPL.items():
                if old in txt:
                    para.runs[0].text = txt.replace(old, new)
                    for r in para.runs[1:]:
                        r.text = ''
                    hits += 1
                    break

prs.save(str(P))
print('replaced', hits)