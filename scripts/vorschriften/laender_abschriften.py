"""Was es amtlich nur eingescannt gibt: mit Texterkennung gelesen, Wort für Wort am Bild geprüft und als Text in abschriften/ abgelegt.
Eine Zeile «§ 1 Anwendungsbereich» beginnt einen Teil, in einer Richtlinie «Nr. 1 Geltungsbereich»; der Rest ist die Schreibweise von aus_text() in aendern.py, «| …» steht nach einer Aufzählung."""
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
gesetz('bund-mbevo', lesung=1, giltAb='', stand='Fassung Dezember 2000, zuletzt geändert Mai 2014', quelle='Bauministerkonferenz (is-argebau.de, Mustervorschriften, Bauaufsicht)', lies=lambda pdf: (aus_datei('bund-mbevo'), {}))


def richtlinie(name):
    """Wie aus_datei(), mit «Nr. 2 Begriffe» und darunter «2.1 Systemböden sind …»."""
    teile = []
    for z in open(os.path.join(O, name + '.txt'), encoding='utf-8').read().strip().split('\n'):
        m = re.match(r'^Nr\. (\d+) (.*)$', z); u = re.match(r'^(\d+\.\d+) (.*)$', z)
        if m: teile.append({'schluessel': m[1], 'nr': 'Nr. ' + m[1], 'titel': m[2], 'gliederung': [], 'inhalt': []}); continue
        k = teile[-1]['inhalt']
        if u or not k: k.append(['a', u[1] if u else '', []])
        k[-1][2].append(['p', u[2] if u else z])
    return teile


def feuerwehr_ni(pdf):
    from aus_pdf import flaechen
    teile = richtlinie('ni-feuerwehr')
    for t in teile:
        if t['schluessel'] in ('3', '9', '10', '13'): t['inhalt'] = flaechen(t['schluessel'], 'ni-feuerwehr')(t['inhalt'])
    return teile, {}


# Niedersachsen: Der Anlagenband von 2012 hat Schriften ohne lesbare Zeichen, das Heft von 2006 zwei Spalten
NDS = 'Niedersächsisches Ministerialblatt (niedersachsen.de)'
heft('ni-mbl-2012-37q', 'https://www.niedersachsen.de/download/127059/Nds._MBl._Nr._37_2012_vom_30.10.2012_Anlagenband_37q.pdf')
gesetz('ni-feuerwehr', giltAb='', stand='Nds. MBl. 2012 Nr. 37, 17. Anlagenband, S. 159', quelle=NDS, lies=feuerwehr_ni)
heft('ni-mbl-2006-21', 'https://www.niedersachsen.de/download/65987/Nds._MBl._Nr._21_2006_vom_28.06.2006_S._603-612.pdf')
gesetz('ni-sysboer', giltAb='', stand='Fassung September 2005 (Nds. MBl. 2006 S. 605)', quelle=NDS, lies=lambda pdf: (richtlinie('ni-sysboer'), {}))
