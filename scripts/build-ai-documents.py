#!/usr/bin/env python3
"""Extract public primary PDFs into page-addressable JSON. Never modifies PDFs.
Install: python -m pip install -r scripts/requirements-ai-documents.txt
Scanned/empty pages are marked unavailable; no OCR or text is invented.
"""
import hashlib
import json
from pathlib import Path
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data/ai-documents'
SOURCES = [
    ('89-pp-fr', 'assets/docs/89-pp_fr.pdf', 'Notification CCE 89/PP — 25 novembre 2026', ['89/pp', '89-pp', '25 novembre', 'november 25', '25 de noviembre']),
    ('89-pp-en', 'assets/docs/89-pp_en.pdf', 'CEC notification 89/PP — English original', ['89-pp_en', 'english original']),
    ('62-det-fr', 'assets/docs/26-2-det2_fr.pdf', 'Deuxième décision CCE — 17 août 2026', ['62/det', '26-2-det2', '17 août', 'august 17', '17 de agosto', 'admissibilité']),
    ('72-rsp-fr', 'assets/docs/72-rsp_fr.pdf', 'Notification du Canada 72-RSP — 16 octobre 2026', ['72-rsp', '16 octobre', 'october 16']),
    ('73-rec-fr', 'assets/docs/73-rec_fr.pdf', 'Accusé de réception CCE 73-REC', ['73-rec']),
    ('0546-eccc-fr', 'assets/docs/petition-546/reponse-eccc-petition-0546-min-334658.pdf', 'Réponse ECCC — pétition 0546', ['0546', '546', 'eccc', 'bvg', 'oag']),
    ('0546-mpo-fr', 'assets/docs/petition-546/reponse-mpo-petition-0546-10nov2026.pdf', 'Réponse MPO — pétition 0546', ['0546', '546', 'mpo', 'dfo', 'bvg', 'oag']),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    for doc_id, file, title, aliases in SOURCES:
        source = ROOT / file
        pages = []
        for number, page in enumerate(PdfReader(source).pages, 1):
            text = (page.extract_text() or '').strip()
            pages.append({'page': number, 'text': text, 'available': len(text) >= 80})
        doc = {'id': doc_id, 'title': title, 'pdf': '/' + file,
               'sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
               'extraction': 'embedded-text-pypdf', 'pages': pages}
        (OUT / (doc_id + '.json')).write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n')
        entries.append({k: doc[k] for k in ['id', 'title', 'pdf', 'sha256']})
        entries[-1].update({'path': '/data/ai-documents/' + doc_id + '.json', 'aliases': aliases,
                            'pageCount': len(pages), 'unavailablePages': [p['page'] for p in pages if not p['available']]})
        print(f'{doc_id}: {len(pages)} pages; unavailable: {entries[-1]["unavailablePages"]}')
    manifest = {'version': 1, 'scope': 'Selected public primary PDFs only; not the entire dossier. Original files remain authoritative.', 'documents': entries}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
