#!/usr/bin/env python3
"""Änderungsgesetze auf ein Gesetz anwenden, so wie das Gesetz- und Verordnungsblatt sie nennt.

  g = Gesetz(teile)
  g.ersetze('59/2', 'nach Absatz 3', 'nach Absatz 4, Absatz 3')          «In Absatz 2 wird … durch … ersetzt»
  g.absatz('59/4', '(4) Eine Prüfung … findet nicht statt.')              «Es wird folgender Absatz 4 angefügt» oder «Absatz 4 erhält folgende Fassung»
  g.punkt('61/1', '3.b', 'neuer Text')                                    «Nummer 3 Buchst. b erhält folgende Fassung»
  g.streiche('64/1', 'Dies gilt nicht für …')                             «Satz 2 wird gestrichen»

Jeder Schritt bricht ab, wenn die Stelle nicht genau so dasteht, wie das Änderungsgesetz sie voraussetzt: Dann fehlt eine Änderung dazwischen.
Text mit Aufzählungen steht zeilenweise: «(1) …» ein Absatz, «1. …», «a) …», «aa) …», «– …» ein Punkt, «| …» ein Satz nach der Aufzählung."""
import copy, re

MARKE = re.compile(r'^(\d{1,3}[a-z]{0,2}\.|[a-z]\)|([a-z])\2\)|\d{1,2}\)|–|-)\s+(.*)$', re.S)
ART = lambda m: 'n' if re.match(r'\d+[a-z]*\.$', m) else 'k' if re.match(r'\d+\)$', m) else 'bb' if re.match(r'([a-z])\1\)$', m) else 'b' if re.match(r'[a-z]\)$', m) else 's'


def aus_text(text):
    """Zeilen → Absätze ['a', Nummer, [Knoten]]"""
    r = []; akt = None; stapel = []
    for z in [x.strip() for x in text.strip().split('\n') if x.strip()]:
        m = re.match(r'^\((\d{1,2}[a-z]{0,2})\)\s*(.*)$', z, re.S)
        if m:
            akt = ['a', m[1], []]; r.append(akt); stapel = []
            if not m[2]: continue
            z = m[2]
            if not MARKE.match(z): akt[2].append(['p', z]); continue
        if akt is None: akt = ['a', '', []]; r.append(akt)
        s = re.match(r'^(\|+)\s*(.*)$', z, re.S)
        if s:
            stapel = stapel[:len(s[1]) - 1]; (stapel[-1][1][1] if stapel else akt[2]).append(['p', s[2]]); continue
        m = MARKE.match(z)
        if m:
            a = ART(m[1]); w = next((i for i, x in enumerate(stapel) if x[0] == a), None); punkt = ['–' if m[1] == '-' else m[1], [['p', m[3]]] if m[3] else []]
            if w is not None: stapel = stapel[:w + 1]; stapel[w][2][1].append(punkt); stapel[w][1] = punkt
            else: l = ['l', [punkt]]; (stapel[-1][1][1] if stapel else akt[2]).append(l); stapel.append([a, punkt, l])
        else: (stapel[-1][1][1] if stapel else akt[2]).append(['p', z])
    return r


def texte(knoten):
    """Alle Textstücke in Lesereihenfolge, als (Liste, Index), damit man sie ändern kann."""
    for i, x in enumerate(knoten):
        if x[0] == 'p' or x[0] == 'f': yield x
        elif x[0] == 'a': yield from texte(x[2])
        elif x[0] == 'l':
            for p in x[1]: yield from texte(p[1])
        elif x[0] == 't':
            for r in x[1] + x[2]:
                for c in r: yield Zelle(c)


class Zelle(list):
    """Eine Zelle einer Tabelle, die sich lesen und schreiben lässt wie ein Absatz."""
    def __init__(self, c): super().__init__(['c', c[0]]); self.c = c
    def __setitem__(self, i, w):
        super().__setitem__(i, w)
        if i == 1: self.c[0] = w


class Gesetz:
    def __init__(self, teile, name=''): self.teile = teile; self.name = name; self.schritte = 0

    def teil(self, nr):
        t = [x for x in self.teile if x['schluessel'] == nr]
        if len(t) != 1: raise SystemExit(f'{self.name}: § {nr} gibt es {len(t)}-mal')
        return t[0]

    def _knoten(self, stelle):
        nr, _, ab = stelle.partition('/'); t = self.teil(nr)
        if not ab: return t['inhalt']
        a = [x for x in t['inhalt'] if x[0] == 'a' and x[1] == ab]
        if len(a) != 1: raise SystemExit(f'{self.name}: § {nr} Abs. {ab} gibt es {len(a)}-mal ({[x[1] for x in t["inhalt"]]})')
        return a[0][2]

    def _punkt(self, stelle, pfad):
        k = self._knoten(stelle) if '/' in stelle else [x for a in self._knoten(stelle) for x in (a[2] if a[0] == 'a' else [a])]; liste = None; punkt = None
        for s in pfad.split('.'):
            gefunden = [(l[1], p) for l in k if l[0] == 'l' for p in l[1] if p[0].rstrip('.)') == s]
            if len(gefunden) != 1: raise SystemExit(f'{self.name}: {stelle} {pfad}: {s} gibt es {len(gefunden)}-mal')
            liste, punkt = gefunden[0]; k = punkt[1]
        return liste, punkt

    def ersetze(self, stelle, alt, neu, mal=1, pfad=None):
        """alt → neu, genau «mal»-mal; steht alt über zwei Textstücke hinweg, bricht es ab. Leerraum zählt nicht."""
        self.schritte += 1; k = self._punkt(stelle, pfad)[1][1] if pfad else self._knoten(stelle); n = 0; m = re.compile(r'\s*'.join(re.escape(w) for w in re.split(r'\s+', alt.strip())) if ' ' in alt.strip() else re.escape(alt))
        for x in list(texte(k)):
            t, z = m.subn(lambda _: neu, x[1])
            if z: x[1] = re.sub(r' {2,}', ' ', re.sub(r' ([.,;:])', r'\1', t)).strip(); n += z
        if n != mal: raise SystemExit(f'{self.name}: {stelle}{" " + pfad if pfad else ""}: «{alt}» steht {n}-mal da, erwartet {mal}-mal\n   ' + ' ¶ '.join(x[1] for x in texte(k))[:900])
        return self

    def streiche(self, stelle, text, mal=1, pfad=None): return self.ersetze(stelle, text, '', mal, pfad)

    def nach(self, stelle, wort, dazu, pfad=None):
        """«Nach dem Wort … werden die Wörter … eingefügt»"""
        return self.ersetze(stelle, wort, wort + ('' if dazu[:1] in ',.;)' else ' ') + dazu, 1, pfad)

    def absatz(self, stelle, text, hinter=None):
        """Absatz ersetzen oder, wenn es ihn nicht gibt, einfügen (hinter dem genannten, sonst nach der Zählung)."""
        self.schritte += 1; nr, _, ab = stelle.partition('/'); t = self.teil(nr); neu = aus_text(text); da = [i for i, x in enumerate(t['inhalt']) if x[0] == 'a' and x[1] == ab]
        if [x[1] for x in neu][0] != ab: raise SystemExit(f'{self.name}: {stelle}: Text beginnt mit Absatz {neu[0][1]}')
        if da: t['inhalt'][da[0]:da[0] + 1] = neu; return self
        w = lambda n: (int(re.match(r'\d+', n)[0]), n) if n else (0, '')
        i = next((k + 1 for k, x in enumerate(t['inhalt']) if x[1] == hinter), None) if hinter is not None else next((k for k, x in enumerate(t['inhalt']) if x[0] == 'a' and w(x[1]) > w(ab)), len(t['inhalt']))
        if i is None: raise SystemExit(f'{self.name}: {stelle}: Absatz {hinter} fehlt')
        t['inhalt'][i:i] = neu; return self

    def ohne_absatz(self, stelle):
        self.schritte += 1; nr, _, ab = stelle.partition('/'); t = self.teil(nr); n = len(t['inhalt']); t['inhalt'] = [x for x in t['inhalt'] if x[1] != ab]
        if len(t['inhalt']) != n - 1: raise SystemExit(f'{self.name}: {stelle} nicht genau einmal da')
        return self

    def zaehle(self, nr, **neu):
        """«Der bisherige Absatz 3 wird Absatz 4»: zaehle('6', _3='4', _4='5')"""
        self.schritte += 1; t = self.teil(nr); m = {k[1:]: v for k, v in neu.items()}; da = [x[1] for x in t['inhalt']]
        for k in m:
            if da.count(k) != 1: raise SystemExit(f'{self.name}: § {nr} Abs. {k} gibt es {da.count(k)}-mal')
        for x in t['inhalt']:
            if x[1] in m: x[1] = m[x[1]]
        return self

    def punkt(self, stelle, pfad, text, hinter=None):
        """Einen Punkt neu fassen; mit hinter='3' (gleiche Ebene) einen neuen dahinter einfügen, hinter='' ganz vorn."""
        self.schritte += 1; oben, _, letzter = pfad.rpartition('.'); inhalt = aus_text(text)[0][2] if text else []
        if hinter is None: self._punkt(stelle, pfad)[1][1][:] = inhalt; return self
        marke = letzter + (')' if letzter.isalpha() else '.')
        if hinter == '':
            k = (self._punkt(stelle, oben)[1][1] if oben else self._knoten(stelle)); l = [x for x in k if x[0] == 'l'][0][1]; l.insert(0, [marke, inhalt]); return self
        liste, p = self._punkt(stelle, (oben + '.' if oben else '') + hinter); liste.insert(liste.index(p) + 1, [p[0][:-1].replace(p[0].rstrip('.)'), '') + marke if False else marke, inhalt]); return self

    def ohne_punkt(self, stelle, pfad):
        self.schritte += 1; liste, p = self._punkt(stelle, pfad); liste.remove(p); return self

    def marken(self, stelle, von, bis, um, oben=''):
        """«Die bisherigen Nummern 3 bis 6 werden die Nummern 4 bis 7»: marken('61/1', 3, 6, 1)"""
        self.schritte += 1; k = self._punkt(stelle, oben)[1][1] if oben else self._knoten(stelle); l = [x for x in k if x[0] == 'l']; n = 0
        for x in l:
            for p in x[1]:
                m = re.match(r'(\d+)\.$', p[0]); b = re.match(r'([a-z])\)$', p[0])
                if m and isinstance(von, int) and von <= int(m[1]) <= bis: p[0] = f'{int(m[1]) + um}.'; n += 1
                elif b and isinstance(von, str) and von <= b[1] <= bis: p[0] = chr(ord(b[1]) + um) + ')'; n += 1
        soll = bis - von + 1 if isinstance(von, int) else ord(bis) - ord(von) + 1
        if n != soll: raise SystemExit(f'{self.name}: {stelle}: {n} Marken umgezählt, erwartet {soll}')
        return self

    def titel(self, nr, text): self.schritte += 1; self.teil(nr)['titel'] = text; return self

    def paragraf(self, nr, titel, text, hinter=None, gliederung=None, name=None):
        """Einen Paragrafen neu fassen oder einfügen (hinter dem genannten)."""
        self.schritte += 1; da = [i for i, x in enumerate(self.teile) if x['schluessel'] == nr]
        if da: t = self.teile[da[0]]; t['inhalt'] = aus_text(text) if text else []; t['titel'] = titel if titel is not None else t['titel']; return self
        i = next((k for k, x in enumerate(self.teile) if x['schluessel'] == hinter), None)
        if i is None: raise SystemExit(f'{self.name}: § {hinter} fehlt')
        self.teile.insert(i + 1, {'schluessel': nr, 'nr': name or '§ ' + nr, 'titel': titel, 'gliederung': gliederung if gliederung is not None else list(self.teile[i]['gliederung']), 'inhalt': aus_text(text) if text else []}); return self

    def ohne_paragraf(self, nr, leer=None):
        """Aufgehoben. Mit leer='(aufgehoben)' bleibt die Nummer stehen."""
        self.schritte += 1; t = self.teil(nr)
        if leer is None: self.teile.remove(t)
        else: t['titel'] = leer; t['inhalt'] = []
        return self

    def umbenannt(self, alt, neu):
        """«Der bisherige § 9 wird § 10»"""
        self.schritte += 1; t = self.teil(alt)
        if any(x['schluessel'] == neu for x in self.teile): raise SystemExit(f'{self.name}: § {neu} gibt es schon')
        t['schluessel'] = neu; t['nr'] = '§ ' + neu; return self

    def ueberall(self, alt, neu, mal=None):
        """In allen Paragrafen ersetzen und zählen."""
        self.schritte += 1; n = 0
        for t in self.teile:
            for x in texte(t['inhalt']):
                if alt in x[1]: n += x[1].count(alt); x[1] = x[1].replace(alt, neu)
        if mal is not None and n != mal: raise SystemExit(f'{self.name}: «{alt}» überall {n}-mal, erwartet {mal}-mal')
        return self

    def text(self, stelle): return ' ¶ '.join(x[1] for x in texte(self._knoten(stelle)))
