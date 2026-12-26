"""Was es amtlich nur eingescannt gibt: mit Texterkennung gelesen, Wort für Wort am Bild geprüft und als Text in abschriften/ abgelegt.
Eine Zeile «§ 1 Anwendungsbereich» beginnt einen Teil; der Rest ist die Schreibweise von aus_text() in aendern.py, «| …» steht nach einer Aufzählung."""
import os, re
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'abschriften')


def aus_datei(name):
    teile = []; zeilen = []
    for z in open(os.path.join(O, name + '.txt'), encoding='utf-8').read().split('\n') + ['§ 0 Ende']:
        m = re.match(r'^§ (\d+[a-z]?) ([A-ZÄÖÜ].*)$', z)
        if m:
            if teile: teile[-1]['inhalt'] = aus_text('\n'.join(zeilen))
            teile.append({'schluessel': m[1], 'nr': '§ ' + m[1], 'titel': m[2], 'gliederung': [], 'inhalt': []}); zeilen = []
        else: zeilen.append(z)
    return teile[:-1]


heft('bund-mbevo', 'https://www.is-argebau.de/verzeichnis.aspx?id=991&o=759O986O991')
gesetz('bund-mbevo', giltAb='', stand='Fassung Dezember 2000, zuletzt geändert Mai 2014', quelle='Bauministerkonferenz (is-argebau.de, Mustervorschriften, Bauaufsicht)', lies=lambda pdf: (aus_datei('bund-mbevo'), {}))
