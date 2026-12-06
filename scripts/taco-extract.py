import csv
import html
import re
import subprocess
import sys

PAGE_A = ['umidade', 'kcal', 'kj', 'protein_g', 'fat_g', 'colesterol_mg', 'carbs_g', 'fiber_g',
          'cinzas', 'calcio_mg', 'magnesio_mg']
PAGE_B = ['manganes_mg', 'fosforo_mg', 'ferro_mg', 'sodium_mg', 'potassio_mg', 'cobre_mg',
          'zinco_mg', 'retinol_mcg', 're_mcg', 'rae_mcg', 'tiamina_mg', 'riboflavina_mg',
          'piridoxina_mg', 'niacina_mg', 'vit_c_mg']
GROUPS = {
    'Cereais e derivados', 'Verduras, hortaliças e derivados', 'Frutas e derivados',
    'Gorduras e óleos', 'Pescados e frutos do mar', 'Carnes e derivados', 'Leite e derivados',
    'Bebidas (alcoólicas e não alcoólicas)', 'Ovos e derivados', 'Produtos açucarados',
    'Miscelâneas', 'Outros alimentos industrializados', 'Alimentos preparados',
    'Leguminosas e derivados', 'Nozes e sementes',
}
WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="[\d.]+">(.*?)</word>')


def value(tok):
    """'6,2' → 6.2 · 'Tr' (traço) → 0 · 'NA', '*', vazio → None · remove notas como '20a'."""
    if tok is None:
        return None
    t = tok.strip().rstrip('abcdefghijklmnopqrstuvwxyz')
    if t == 'Tr':
        return 0.0
    try:
        return float(t.replace(',', '.'))
    except ValueError:
        return None


def rows_of(words):
    """Agrupa palavras em linhas pela coordenada y (tolerância de 2 pt)."""
    lines = []
    for w in sorted(words, key=lambda w: (w[1], w[0])):
        if lines and abs(lines[-1][0] - w[1]) < 2:
            lines[-1][1].append(w)
        else:
            lines.append([w[1], [w]])
    return [sorted(ws, key=lambda w: w[0]) for _, ws in lines]


def parse_page(words):
    texts = ' '.join(w[3] for w in words[:80])
    if 'Centesimal' in texts:
        table = 1
    elif 'Ácidos' in texts and 'turados' in texts:
        table = 2
    else:
        return None
    lines = rows_of(words)
    unit_line = next((l for l in lines if sum(w[3].startswith('(') for w in l) >= 8), None)
    if unit_line is None:
        return None
    anchors = [(w[0] + w[2]) / 2 for w in unit_line if w[3].startswith('(')]
    if table == 1:
        cols = PAGE_A if len(anchors) == len(PAGE_A) else PAGE_B if len(anchors) == len(PAGE_B) else None
    else:
        cols = ['sat_fat_g'] + [None] * (len(anchors) - 1)
    if cols is None:
        raise SystemExit(f'cabeçalho inesperado: {len(anchors)} colunas')
    first_anchor = anchors[0]
    out = []
    for line in lines:
        if line[0][1] <= unit_line[0][1] + 1:
            continue
        first = line[0][3]
        left = [w for w in line if w[2] < first_anchor - 6]
        text_left = ' '.join(w[3] for w in left)
        if re.fullmatch(r'\d{1,3}', first) and line[0][0] < 115:
            name = ' '.join(w[3] for w in left[1:])
            vals = {}
            for w in line:
                if w in left:
                    continue
                cx = (w[0] + w[2]) / 2
                i = min(range(len(anchors)), key=lambda k: abs(anchors[k] - cx))
                if cols[i]:
                    vals[cols[i]] = w[3]
            out.append({'number': int(first), 'name': name, 'vals': vals})
        elif text_left in GROUPS:
            out.append({'group': text_left})
        elif out and left and 'number' in out[-1] and len(left) == len(line):
            out[-1]['name'] = (out[-1]['name'] + ' ' + text_left).strip()
    return table, cols, out


def main(pdf, dest):
    raw = subprocess.run(['pdftotext', '-bbox', pdf, '-'], capture_output=True, text=True, check=True).stdout
    foods = {}
    group = None
    for page in raw.split('<page ')[1:]:
        words = [(float(a), float(b), float(c), html.unescape(t)) for a, b, c, t in WORD.findall(page)]
        parsed = parse_page(words)
        if not parsed:
            continue
        table, cols, items = parsed
        for it in items:
            if 'group' in it:
                group = it['group']
                continue
            f = foods.setdefault(it['number'], {'number': it['number']})
            if table == 1 and cols is PAGE_A:
                f['name'], f['group'] = re.sub(r' \d$', '', it['name']), group
            for k, v in it['vals'].items():
                f[k] = value(v)
    fields = ['number', 'name', 'group', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'sat_fat_g',
              'fiber_g', 'sodium_mg', 'colesterol_mg', 'calcio_mg', 'magnesio_mg', 'manganes_mg',
              'fosforo_mg', 'ferro_mg', 'potassio_mg', 'cobre_mg', 'zinco_mg', 'retinol_mcg',
              'rae_mcg', 'tiamina_mg', 'riboflavina_mg', 'piridoxina_mg', 'niacina_mg', 'vit_c_mg']
    rows = [foods[n] for n in sorted(foods)]
    assert [r['number'] for r in rows] == list(range(1, len(rows) + 1)), 'numeração com buracos'
    assert len(rows) == 597, f'esperava 597 alimentos, li {len(rows)}'
    missing = [r['number'] for r in rows if not r.get('name') or not r.get('group')]
    assert not missing, f'sem nome ou grupo: {missing[:10]}'
    print('sem kcal na TACO:', [r['number'] for r in rows if r.get('kcal') is None])
    with open(dest, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=fields, delimiter=';', extrasaction='ignore')
        w.writeheader()
        for r in rows:
            w.writerow({k: ('' if r.get(k) is None else r[k]) for k in fields})
    print(f'{len(rows)} alimentos → {dest}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
