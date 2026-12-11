# -*- coding: utf-8 -*-
"""把答辩 PPT 里的教师姓名改为米增（保留原格式）"""
from pathlib import Path
from pptx import Presentation

P = Path(r'C:\Users\S7766\Desktop\flower-shop\deliverables\Web 前端大作业答辩_20242103085_苏萌.pptx')
prs = Presentation(str(P))

hits = 0
for slide in prs.slides:
    for shape in slide.shapes:
        if not shape.has_text_frame:
            continue
        for para in shape.text_frame.paragraphs:
            for run in para.runs:
                if '松云' in run.text:
                    run.text = run.text.replace('松云', '米增')
                    hits += 1

prs.save(str(P))
print('replaced', hits)