"""Synthetic original content only; tests extraction plumbing, not intelligent selection."""
import json, sys, tempfile, unittest
from pathlib import Path
import pymupdf as pdf
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from probe_pdf import run, page_numbers, file_hash
from restore_baseline import restore, ROOT

class ProbeTests(unittest.TestCase):
    def test_page_range(self):
        self.assertEqual(page_numbers('2-3,1,3',4),[1,2,3]); self.assertRaises(ValueError,page_numbers,'0-3',4)
    def test_native_geometry_and_order(self):
        with tempfile.TemporaryDirectory() as d:
            src=Path(d)/'synthetic.pdf'; out=Path(d)/'probe.jsonl'
            with pdf.open() as doc:
                p=doc.new_page(width=600,height=800)
                # Deliberately insert the right column first. Native extraction must expose raw order, not claim to infer reading order.
                p.insert_text((340,110),'Right column example',fontsize=12)
                p.insert_text((40,110),'Left column example',fontsize=12)
                p.insert_text((40,75),'7',fontsize=36)
                p.insert_text((40,150),'A',fontsize=28)
                p.insert_text((62,150),' small example',fontsize=12)
                p.insert_text((40,785),'1',fontsize=10)
                doc.new_page().insert_text((40,40),'Next page example'); doc.save(src)
            before=file_hash(src); run(src,out,'1'); self.assertEqual(before,file_hash(src))
            header,page=[json.loads(l) for l in out.read_text().splitlines()]
            self.assertEqual(header['pageCount'],2); self.assertEqual(header['documentHash'],before)
            self.assertEqual(page['width'],600); self.assertEqual(page['page'],1)
            self.assertEqual(page['analysisStatus'],'native-extraction-only'); self.assertEqual(page['flows'],[])
            self.assertTrue(all(r['kind']=='unknown' for r in page['regions']))
            text=''.join(g['rawText'] for g in page['glyphs']); self.assertLess(text.index('Right'),text.index('Left'))
            self.assertEqual(len(set(g['id'] for g in page['glyphs'])),len(page['glyphs']))
            self.assertTrue(all(g['bbox'][2]>g['bbox'][0] for g in page['glyphs']))
            self.assertTrue(all(g['quad'] and len(g['quad'])==4 for g in page['glyphs']))
            self.assertRaises(ValueError,run,src,src,'1')
    def test_local_baseline_if_present(self):
        original=ROOT/'local/private/cell_biology_workspace_v29.html'
        if not original.exists(): self.skipTest('Private V29 baseline not supplied on this clone')
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'restored.html'; restore(original,ROOT/'baseline/workspace-v29.template.html',out)
            self.assertEqual(file_hash(original),file_hash(out))
if __name__=='__main__': unittest.main()
