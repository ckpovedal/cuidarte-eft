"""Consolida los registros por persona en un solo registro para el informe.

Uso (desde la raíz del repositorio):  python3 qa/consolidar_registros.py

Lee evidencias/registro_ejecuciones_*.csv y evidencias/incidentes_*.csv
(un par de archivos por integrante) y genera:

- evidencias/registro_consolidado.csv: todas las ejecuciones, ordenadas por
  fecha e ID, con una columna extra con los incidentes en numeración final.
- evidencias/incidentes_consolidado.csv: todos los incidentes renumerados para
  el informe (INC-01 el más grave), con la columna "ID de trabajo" que
  conserva el ID original para la trazabilidad.

No modifica los archivos de cada persona. Se detiene si hay IDs repetidos,
filas con un número de columnas distinto al encabezado o incidentes citados
que no existen.
"""

import csv
import glob
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
EVID = RAIZ / "evidencias"
SEVERIDAD = {"Crítico": 0, "Alto": 1, "Medio": 2, "Bajo": 3}
PATRON_INC = re.compile(r"INC-(?:[A-Z]{2}-)?\d+")


def leer(patron):
    encabezado, filas = None, []
    for ruta in sorted(glob.glob(str(EVID / patron))):
        if ruta.endswith("_consolidado.csv"):
            continue  # salidas de este mismo script
        with open(ruta, encoding="utf-8-sig", newline="") as h:
            datos = list(csv.reader(h, delimiter=";"))
        if not datos:
            continue
        if encabezado is None:
            encabezado = datos[0]
        elif datos[0] != encabezado:
            sys.exit(f"Encabezado distinto en {ruta}")
        for n, fila in enumerate(datos[1:], start=2):
            if len(fila) != len(encabezado):
                sys.exit(f"{ruta}, línea {n}: {len(fila)} columnas (se esperan {len(encabezado)})")
            filas.append(fila)
    if encabezado is None:
        sys.exit(f"No hay archivos {patron} en {EVID}")
    ids = [f[0] for f in filas]
    repetidos = {i for i in ids if ids.count(i) > 1}
    if repetidos:
        sys.exit(f"IDs repetidos en {patron}: {sorted(repetidos)}")
    return encabezado, filas


def escribir(nombre, filas):
    with open(EVID / nombre, "w", encoding="utf-8-sig", newline="") as h:
        csv.writer(h, delimiter=";", quoting=csv.QUOTE_ALL, lineterminator="\n").writerows(filas)


def main():
    enc_inc, incidentes = leer("incidentes_*.csv")
    enc_reg, ejecuciones = leer("registro_ejecuciones_*.csv")
    i_sev, i_fecha = enc_inc.index("Severidad"), enc_inc.index("Fecha detección")

    desconocidas = [f[0] for f in incidentes if f[i_sev] not in SEVERIDAD]
    if desconocidas:
        sys.exit(f"Severidad no reconocida en: {desconocidas}")

    incidentes.sort(key=lambda f: (SEVERIDAD[f[i_sev]], f[i_fecha], f[0]))
    final = {f[0]: f"INC-{n:02d}" for n, f in enumerate(incidentes, start=1)}

    escribir("incidentes_consolidado.csv",
             [["ID final", "ID de trabajo"] + enc_inc[1:]]
             + [[final[f[0]], f[0]] + f[1:] for f in incidentes])

    i_inc, i_fecha_ej = enc_reg.index("Incidente"), enc_reg.index("Fecha")
    salida = []
    for f in sorted(ejecuciones, key=lambda f: (f[i_fecha_ej], f[0])):
        citados = PATRON_INC.findall(f[i_inc])
        faltan = [c for c in citados if c not in final]
        if faltan:
            sys.exit(f"{f[0]} cita incidentes inexistentes: {faltan}")
        salida.append(f + ["; ".join(final[c] for c in citados)])
    escribir("registro_consolidado.csv", [enc_reg + ["Incidente (ID final)"]] + salida)

    print(f"{len(ejecuciones)} ejecuciones y {len(incidentes)} incidentes consolidados.")
    for f in incidentes:
        print(f"  {final[f[0]]} ← {f[0]} ({f[i_sev]})")


if __name__ == "__main__":
    main()
