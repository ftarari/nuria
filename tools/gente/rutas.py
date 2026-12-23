# Dónde está cada cosa. FUENTES: lo que se descarga (ver LEEME.md) · TRABAJO: archivos intermedios · GENTE: lo que usa la app
import os
AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
FUENTES = os.path.join(os.environ.get('GENTE_FUENTES', os.path.expanduser('~/gente/fuentes')), '')
TRABAJO = os.path.join(os.environ.get('GENTE_TRABAJO', os.path.expanduser('~/gente/trabajo')), '')
GENTE = os.path.join(os.environ.get('GENTE_SALIDA', os.path.join(AQUI, '../../gente')), '')
SAL, TEX = TRABAJO + 'sal/', TRABAJO + 'tex/'
for d in (SAL, TEX, GENTE): os.makedirs(d, exist_ok=True)
