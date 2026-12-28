#!/usr/bin/env python3
"""Restore the local V29 assets into the tracked HTML template; never modify the original."""
from pathlib import Path
import hashlib, json, re, argparse
ROOT = Path(__file__).resolve().parents[1]
RULES = {
    'BRIEF_DATA': r'(?<=<script type="application/octet-stream" id="briefData">)[\s\S]*?(?=</script>)',
    'BRIEF_BUNDLE': r'(?<=<script id="b7Data" type="application/json">)[\s\S]*?(?=</script>)',
    'WORD_LIST': r'(?<=const v28Lex=)"[^"\n]*"',
}
def restore(original, template, output):
    raw = original.read_bytes()
    expected = json.loads((ROOT/'baseline/manifest.json').read_text())['original_sha256']
    if hashlib.sha256(raw).hexdigest() != expected:
        raise ValueError('This is not the preserved V29 original. Do not substitute another version.')
    source = raw.decode('utf-8'); result = template.read_bytes().decode('utf-8')
    for key, pattern in RULES.items():
        marker = '__LOCAL_'+key+'__'; match = re.search(pattern, source)
        if not match or result.count(marker)!=1:
            raise ValueError(f'Missing or duplicate asset marker: {key}')
        result = result.replace(marker, match.group(0), 1)
    if output.resolve() == original.resolve():
        raise ValueError('Refusing to overwrite the original')
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(result.encode('utf-8'))
    return hashlib.sha256(output.read_bytes()).hexdigest()
if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--original',type=Path,default=ROOT/'local/private/cell_biology_workspace_v29.html')
    p.add_argument('--output',type=Path,default=ROOT/'local/workspace.html')
    args=p.parse_args()
    print('Restored:',args.output, 'SHA-256:',restore(args.original,ROOT/'baseline/workspace-v29.template.html',args.output))
