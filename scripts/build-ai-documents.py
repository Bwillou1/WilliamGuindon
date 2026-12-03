#!/usr/bin/env python3
"""Build page-addressable JSON, individual TXT and a combined public text library.
Install: python -m pip install -r scripts/requirements-ai-documents.txt
Never modifies PDFs. Scanned pages are marked unavailable, not invented/OCR'd.
Contact details are omitted; the SEM cover is deliberately not transcribed.
"""
import hashlib
import json
import re
from pathlib import Path
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data/ai-documents'
SOURCES = [
    ('89-pp-fr', 'assets/docs/89-pp_fr.pdf', 'Notification CCE 89/PP — 25 novembre 2026', ['89/pp', '89-pp', '25 novembre', 'november 25', '25 de noviembre']),
    ('89-pp-en', 'assets/docs/89-pp_en.pdf', 'CEC notification 89/PP — English original', ['89-pp_en', 'english original']),
    ('62-det-fr', 'assets/docs/26-2-det2_fr.pdf', 'Deuxième décision CCE — 17 août 2026', ['62/det', '26-2-det2', '17 août', 'august 17', '17 de agosto', 'admissibilité', 'détermination', 'détermination du secrétariat']),
    ('72-rsp-fr', 'assets/docs/72-rsp_fr.pdf', 'Notification du Canada 72-RSP — 16 octobre 2026', ['72-rsp', '16 octobre', 'october 16', 'réponse du canada', 'réponse canada', 'canada response', 'canada s response', 'respuesta de canada']),
    ('73-rec-fr', 'assets/docs/73-rec_fr.pdf', 'Accusé de réception CCE 73-REC', ['73-rec']),
    ('0546-eccc-fr', 'assets/docs/petition-546/reponse-eccc-petition-0546-min-334658.pdf', 'Réponse ECCC — pétition 0546', ['0546', '546', 'eccc', 'bvg', 'bgv', 'oag', 'réponses bvg', 'réponses bgv']),
    ('0546-mpo-fr', 'assets/docs/petition-546/reponse-mpo-petition-0546-10nov2026.pdf', 'Réponse MPO — pétition 0546', ['0546', '546', 'mpo', 'dfo', 'bvg', 'bgv', 'oag', 'réponses bvg', 'réponses bgv']),
    ('sem-revisee-fr', 'assets/docs/26-3-rsub_fr_redacted.pdf', 'Communication révisée SEM-26-003 — 16 juillet 2026 (hors page de garde)', ['sem-26-003', 'sem', 'ma sem', 'ma communication', 'communication révisée', 'soumission révisée', '26-3-rsub', 'revised submission', 'comunicación revisada']),
    ('premiere-det-fr', 'assets/docs/26-3-det_fr.pdf', 'Première décision CCE — 3 juin 2026', ['26-3-det', 'première décision', 'première détermination', '3 juin', 'june 3', '3 de junio']),
    ('0546-petition-fr', 'assets/docs/petition-546-cedd-bvg.pdf', 'Pétition environnementale 0546 au BVG', ['pétition bvg', 'pétition bgv', 'texte de la pétition', 'petition 0546', 'pétition 0546', 'oag petition']),
]

CONTACT_PATTERNS = [
    re.compile(r'[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}'),
    re.compile(r'\b[A-Z]\d[A-Z][ \t]?\d[A-Z]\d\b'),
    re.compile(r'(?<!\d)(?:\+?1[ .-]?)?\(?[2-9]\d{2}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)'),
]
OMITTED = '[COORDONNEES_OMISES]'
NOTICE = ('Transcription de la couche texte des PDF publics sélectionnés, pas un résumé et pas un OCR. '
          'Les motifs de courriels, téléphones et codes postaux sont omis ; ce filtre ne garantit pas une anonymisation exhaustive. '
          'La page de garde de la SEM n’est pas transcrite pour préserver le caviardage. '
          'Les pages non extractibles sont signalées. La pagination est celle des fichiers PDF. '
          'Les originaux font foi ; vérifier leur mise en page et les tableaux. '
          'Les annexes externes et tous les autres documents du dossier ne sont pas inclus.')


def omit_contacts(text):
    """Remove contact patterns without putting their original values in logs or exports."""
    for pattern in CONTACT_PATTERNS:
        text = pattern.sub(OMITTED, text)
    return text


def render_text(doc):
    lines = [doc['title'], f"IDENTIFIANT : {doc['id']}",
             f"SOURCE PDF : https://williamguindon.me{doc['pdf']}",
             f"SHA-256 DU PDF ORIGINAL : {doc['sha256']}", NOTICE, '']
    for page in doc['pages']:
        status = 'TEXTE DISPONIBLE' if page['available'] else 'NON TRANSCRITE'
        lines += [f"[DOCUMENT {doc['id']} | PAGE PDF {page['page']}/{len(doc['pages'])} | {status}]",
                  page['text'] if page['available'] else f"[Texte non fourni : {page.get('unavailableReason', 'non extractible')}]"]
        lines += ['']
    return '\n'.join(lines).rstrip() + '\n'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    texts = []
    for doc_id, file, title, aliases in SOURCES:
        source = ROOT / file
        pages = []
        for number, page in enumerate(PdfReader(source).pages, 1):
            if doc_id == 'sem-revisee-fr' and number == 1:
                # Do not even extract this cover: overlaid redactions can leave
                # readable contact information in a PDF's underlying text layer.
                pages.append({'page': number, 'text': '', 'available': False,
                              'unavailableReason': 'page de garde exclue pour préserver le caviardage'})
                continue
            raw = (page.extract_text() or '').strip()
            text = omit_contacts(raw)
            available = len(text) >= 80
            item = {'page': number, 'text': text if available else '', 'available': available}
            if text != raw:
                item['privacyFiltered'] = True
            if not available:
                item['unavailableReason'] = 'couche texte insuffisante ou absente ; aucun OCR effectué'
            pages.append(item)
        doc = {'id': doc_id, 'title': title, 'pdf': '/' + file,
               'sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
               'extraction': 'embedded-text-pypdf',
               'textPolicy': 'contact-patterns-omitted; SEM cover not transcribed', 'pages': pages}
        (OUT / (doc_id + '.json')).write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n')
        text = render_text(doc)
        (OUT / (doc_id + '.txt')).write_text(text)
        texts.append(text)
        entries.append({k: doc[k] for k in ['id', 'title', 'pdf', 'sha256']})
        entries[-1].update({'path': '/data/ai-documents/' + doc_id + '.json',
                            'txt': '/data/ai-documents/' + doc_id + '.txt', 'aliases': aliases,
                            'pageCount': len(pages),
                            'availablePageCount': sum(p['available'] for p in pages),
                            'unavailablePages': [p['page'] for p in pages if not p['available']]})
        print(f'{doc_id}: {len(pages)} pages; unavailable: {entries[-1]["unavailablePages"]}')
    manifest = {'version': 2, 'scope': NOTICE,
                'catalogue': '/data/ai-documents/catalogue.txt',
                'bundle': '/data/ai-documents/dossier-principal.txt', 'documents': entries}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    base_url = 'https://williamguindon.me'
    catalogue = ['BIBLIOTHÈQUE TEXTUELLE — SEM-26-003 / CCE / CANADA / BVG', '', NOTICE, '',
                 'FICHIER REGROUPÉ : ' + base_url + manifest['bundle'],
                 'INDEX MACHINE : ' + base_url + '/data/ai-documents/manifest.json', '', 'DOCUMENTS DISPONIBLES', '']
    for entry in entries:
        unavailable = ', '.join(map(str, entry['unavailablePages'])) or 'aucune'
        catalogue += [entry['title'], f"Identifiant : {entry['id']}",
                      f"Texte : {base_url}{entry['txt']}",
                      f"Original : {base_url}{entry['pdf']}",
                      f"Pages transcrites : {entry['availablePageCount']}/{entry['pageCount']} ; non transcrites : {unavailable}.", '']
    catalogue += ['UTILISATION PAR L’ASSISTANT',
                  'L’assistant consulte les transcriptions JSON issues des mêmes textes, pas les fichiers PDF.',
                  'Il ne reçoit pas nécessairement tout le fichier regroupé : la sélection de pages reste bornée et annoncée.',
                  'Ne pas confondre les allégations de la communication, les déterminations du Secrétariat et les réponses des ministères.',
                  'Une page non transcrite ou une information absente ne doit jamais être reconstituée ou inventée.', '']
    (OUT / 'catalogue.txt').write_text('\n'.join(catalogue))
    bundle = ['DOSSIER PRINCIPAL — TEXTES DES PIÈCES PUBLIQUES SÉLECTIONNÉES', NOTICE, '',
              'SOMMAIRE', *[f"- {entry['id']} : {entry['title']}" for entry in entries], '', '=' * 80, '']
    (OUT / 'dossier-principal.txt').write_text('\n'.join(bundle) + ('\n' + '=' * 80 + '\n\n').join(texts))


if __name__ == '__main__':
    main()
