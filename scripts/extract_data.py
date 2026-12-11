"""Extrae los datos del Censo 2022 desde el Excel a assets/data.js.

Hojas usadas:
  - "2 Provincias"          -> provincias y totales de Catamarca
  - "12 Edades"             -> estructura por edad y sexo (total del pais)
  - "13 Deptos Catamarca"   -> poblacion 2022 por departamento
  - "1 Totales"             -> indicadores generales (hogares, superficie, etc.)
"""

import json
from pathlib import Path

import openpyxl

BASE_DIR = Path(__file__).resolve().parent.parent
XLSX = BASE_DIR / "datos_censo_2022 (1).xlsx"
OUT = BASE_DIR / "assets" / "data.js"


def as_int(value):
    return int(round(float(value)))


def main():
    wb = openpyxl.load_workbook(XLSX, data_only=True)

    # --- 2 Provincias -----------------------------------------------------
    ws = wb["2 Provincias"]
    provinces = []
    for row in list(ws.iter_rows(values_only=True))[6:]:
        if not row[0] or not isinstance(row[2], (int, float)):
            continue
        provinces.append(
            {
                "nombre": str(row[0]).strip(),
                "poblacion": as_int(row[2]),
                "mujeres": as_int(row[4]),
                "varones": as_int(row[5]),
                "superficie": float(row[6]),
                "densidad": float(row[7]),
                "crecimiento": float(row[3]),
            }
        )
    country_total = sum(p["poblacion"] for p in provinces)
    provinces.sort(key=lambda p: p["poblacion"], reverse=True)
    for rank, p in enumerate(provinces, start=1):
        p["ranking"] = rank
        p["porcentaje"] = round(p["poblacion"] / country_total * 100, 2)

    catamarca = next(p for p in provinces if p["nombre"] == "Catamarca")

    # --- 12 Edades (total del pais) --------------------------------------
    ws = wb["12 Edades"]
    ages = []
    for row in list(ws.iter_rows(values_only=True))[5:]:
        if not row[0] or not isinstance(row[1], (int, float)):
            continue
        ages.append(
            {
                "grupo": str(row[0]).strip(),
                "mujeres": as_int(row[1]),
                "varones": as_int(row[2]),
            }
        )
    ages_total = sum(a["mujeres"] + a["varones"] for a in ages)

    # --- 13 Deptos Catamarca ---------------------------------------------
    ws = wb["13 Deptos Catamarca"]
    departments = []
    for row in list(ws.iter_rows(values_only=True))[4:]:
        if not row[0] or not isinstance(row[2], (int, float)):
            continue
        departments.append(
            {
                "nombre": str(row[0]).strip(),
                "poblacion": as_int(row[2]),
            }
        )
    departments.sort(key=lambda d: d["poblacion"], reverse=True)
    dept_total = sum(d["poblacion"] for d in departments)
    for d in departments:
        d["porcentaje"] = round(d["poblacion"] / dept_total * 100, 2)

    # --- 1 Totales (indicadores) -----------------------------------------
    ws = wb["1 Totales"]
    kpis = {}
    for row in list(ws.iter_rows(values_only=True))[5:]:
        if not row[0]:
            continue
        kpis[str(row[0]).strip()] = {"argentina": row[1], "catamarca": row[2]}

    def kpi(name, scope, default=None):
        item = kpis.get(name)
        if not item:
            return default
        value = item[scope]
        return value if value is not None else default

    payload = {
        "fuente": "INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos.",
        "fuenteUrl": "https://censo.gob.ar/index.php/datos_definitivos/",
        "argentina": {
            "poblacion": country_total,
            "hogares": as_int(kpi("Hogares", "argentina", 0)),
            "superficie": kpi("Superficie (km²)", "argentina"),
            "densidad": kpi("Densidad (habitantes por km²)", "argentina"),
            "edadMediana": kpi("Edad mediana (años)", "argentina"),
        },
        "catamarca": {
            **catamarca,
            "hogares": as_int(kpi("Hogares", "catamarca", 0)),
            "edadMediana": kpi("Edad mediana (años)", "catamarca"),
            "internet": kpi("Hogares con internet en la vivienda (%)", "catamarca"),
            "aguaRed": kpi("Hogares con agua de red (%)", "catamarca"),
        },
        "provincias": provinces,
        "edades": ages,
        "edadesTotalPais": True,
        "edadesTotal": ages_total,
        "departamentos": departments,
        "departamentosTotal": dept_total,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    js = (
        "/* Generado por scripts/extract_data.py a partir de datos_censo_2022 (1).xlsx */\n"
        "window.CENSO = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    OUT.write_text(js, encoding="utf-8")

    print(f"OK -> {OUT}")
    print(f"Provincias: {len(provinces)} | total pais: {country_total:,}")
    print(f"Catamarca: {catamarca['poblacion']:,} | mujeres: {catamarca['mujeres']:,} | varones: {catamarca['varones']:,}")
    print(f"Edades: {len(ages)} grupos | total pais: {ages_total:,}")
    print(f"Departamentos: {len(departments)} | total: {dept_total:,}")


if __name__ == "__main__":
    main()
