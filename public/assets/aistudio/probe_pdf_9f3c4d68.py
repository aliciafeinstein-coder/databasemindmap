#!/usr/bin/env python3
"""Local-only extraction probe: native glyph geometry and raw PDF order, not semantic classification."""
import argparse, hashlib, json, sys
from pathlib import Path
import pymupdf as pdf

def file_hash(path):
    digest=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):
            digest.update(chunk)
    return digest.hexdigest()

def coords(items): return [round(float(v),4) for v in items]
def page_record(page):
    # PyMuPDF text coordinates are in the unrotated page coordinate system.
    raw=page.get_text('rawdict', flags=pdf.TEXTFLAGS_RAWDICT & ~pdf.TEXT_PRESERVE_IMAGES, sort=False)
    glyphs=[]; lines=[]; regions=[]
    for bi,block in enumerate(raw['blocks']):
        if block['type']!=0: continue
        rid=f'p{page.number+1}-b{bi}'; line_ids=[]
        for li,line in enumerate(block['lines']):
            lid=f'{rid}-l{li}'; ids=[]
            for si,span in enumerate(line['spans']):
                for ci,ch in enumerate(span['chars']):
                    gid=f'{lid}-s{si}-c{ci}'; ids.append(gid)
                    try:
                        q=pdf.recover_char_quad(line['dir'],span,ch)
                        quad=[coords(p) for p in (q.ul,q.ur,q.lr,q.ll)]
                    except (ValueError,TypeError,AttributeError): quad=None
                    glyphs.append({'id':gid,'rawText':ch['c'],'bbox':coords(ch['bbox']),'quad':quad,
                        'origin':coords(ch['origin']),'font':span['font'],'size':span['size'],
                        'flags':span['flags'],'sourceRef':[bi,li,si,ci],'provenance':'native-pymupdf'})
            line_ids.append(lid)
            lines.append({'id':lid,'glyphIds':ids,'bbox':coords(line['bbox']),
                'direction':coords(line['dir']),'regionId':rid})
        regions.append({'id':rid,'kind':'unknown','bbox':coords(block['bbox']),'lineIds':line_ids,
            'provenance':'raw-text-block','confidence':None})
    return {'recordType':'page','page':page.number+1,'width':page.cropbox.width,'height':page.cropbox.height,
        'rotation':page.rotation,'cropBox':coords(page.cropbox),'mediaBox':coords(page.mediabox),
        'glyphs':glyphs,'lines':lines,'regions':regions,
        'images':[{'bbox':coords(i['bbox']),'width':i['width'],'height':i['height']} for i in page.get_image_info()],
        'flows':[], 'analysisStatus':'native-extraction-only'}

def page_numbers(spec,count):
    if not spec: return range(1,count+1)
    numbers=set()
    for part in spec.split(','):
        a,sep,b=part.strip().partition('-'); start=int(a); end=int(b) if sep else start
        if not 1<=start<=end<=count: raise ValueError(f'Invalid 1-based page range: {part}')
        numbers.update(range(start,end+1))
    return sorted(numbers)

def run(source,output,spec=None):
    source=source.resolve();output=output.resolve()
    if source==output: raise ValueError('Output must not overwrite the original PDF')
    digest=file_hash(source)
    with pdf.open(source) as doc:
        if doc.needs_pass: raise ValueError('Password-protected PDF: unlock locally before probing.')
        pages=page_numbers(spec,len(doc)); output.parent.mkdir(parents=True,exist_ok=True)
        with output.open('w',encoding='utf-8') as f:
            def emit(record): f.write(json.dumps(record,ensure_ascii=False,separators=(',',':'))+'\n')
            emit({'recordType':'document','schemaVersion':1,'documentHash':digest,'analyzerVersion':'native-probe-0.1',
                'libraryVersion':pdf.VersionBind,'pageCount':len(doc),'coordinateSystem':'unrotated-page-points-top-left',
                'analysisStatus':'native-extraction-only'})
            for n in pages:
                emit(page_record(doc[n-1])); print(f'Extracted page {n}/{len(doc)}',file=sys.stderr)
    return output

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('pdf',type=Path)
    p.add_argument('--pages',help='1-based ranges, e.g. 26-31,50'); p.add_argument('--output',type=Path,required=True)
    args=p.parse_args()
    try: print(run(args.pdf,args.output,args.pages))
    except (ValueError,OSError,RuntimeError) as e: p.exit(1,f'Error: {e}\n')
