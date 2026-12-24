#!/usr/bin/env python3
"""Baja las grabaciones originales de la música de fondo (archive.org).

Uso: bajar.py CARPETA   ->   CARPETA/<pieza>_<n>.<ext>
"""
import json, os, subprocess, sys, urllib.parse
AQUI = os.path.dirname(os.path.abspath(__file__))


def archivo(carpeta, k, n, f): return os.path.join(carpeta, f"{k}_{n}{os.path.splitext(f)[1]}")


if __name__ == '__main__':
    dst = sys.argv[1]; os.makedirs(dst, exist_ok=True)
    for k, v in json.load(open(os.path.join(AQUI, 'piezas.json'), encoding='utf-8')).items():
        if k == '_': continue
        for n, f in enumerate(v['f']):
            s = archivo(dst, k, n, f)
            if os.path.exists(s): continue
            subprocess.run(['curl', '-fsSL', '--retry', '3', '-o', s, f"https://archive.org/cors/{v['item']}/{urllib.parse.quote(f)}"], check=True); print(s)
