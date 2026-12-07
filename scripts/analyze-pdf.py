#!/usr/bin/env python3
"""Analyze a recipe PDF export for oversized table rows."""
import sys
import pdfplumber

path = sys.argv[1] if len(sys.argv) > 1 else 'Black Channa Sundal.pdf'
pdf = pdfplumber.open(path)
for pi, page in enumerate(pdf.pages):
    tables = page.find_tables()
    for ti, t in enumerate(tables):
        print(f'page {pi+1} table {ti+1} bbox={t.bbox}')
        for ri, row in enumerate(t.rows):
            h = row.bbox[3] - row.bbox[1]
            cells = []
            for c in row.cells:
                if c is None: 
                    cells.append('')
                    continue
                try:
                    txt = page.within_bbox(c).extract_text() or ''
                except Exception:
                    txt = ''
                cells.append(txt.replace('\n', ' ')[:60])
            flag = '  <-- TALL' if h > 40 else ''
            print(f'  row {ri:2d} h={h:5.1f}{flag} | ' + ' | '.join(cells))
