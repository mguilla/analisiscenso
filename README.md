# Catamarca en números · Censo 2022

🌐 **Sitio publicado:** <https://analisiscenso-catamarca.vercel.app>

Tablero web interactivo con datos poblacionales de la provincia de Catamarca
(Argentina) surgidos del **Censo Nacional de Población, Hogares y Viviendas 2022**
(INDEC). La página tiene una portada y tres secciones navegables desde un menú
lateral, con gráficos responsivos construidos con Chart.js.

## Secciones

1. **País** — gráfico de torta con la participación porcentual de cada una de las
   24 jurisdicciones en la población total del país (45.892.285 habitantes).
2. **Edad y Género** — gráfico de torta con mujeres y varones de Catamarca
   (219.098 y 210.464, sobre 429.562 habitantes) y gráfico de barras agrupadas
   por grupo de edad y sexo.
3. **Población de los Departamentos de Catamarca** — gráfico de barras
   horizontales y tabla con la población 2022 de los 16 departamentos.

## Archivos

```
index.html                  Página principal
assets/styles.css           Estilos y diseño responsivo
assets/app.js               Navegación y gráficos
assets/data.js              Datos extraídos del Excel (generado)
assets/vendor/chart.umd.min.js   Chart.js 4.4.7 (local, sin CDN)
assets/hero-catamarca.jpg   Foto de portada (Cuesta del Portezuelo)
scripts/extract_data.py     Script que genera assets/data.js desde el Excel
datos_censo_2022 (1).xlsx   Archivo fuente del Censo 2022
```

Para regenerar los datos:

```bash
python scripts/extract_data.py
```

## Ejecutar en local

```bash
python -m http.server 4173
```

Luego abrir <http://localhost:4173>.

## Fuente de los datos

INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. Resultados
definitivos: <https://censo.gob.ar/index.php/datos_definitivos/>

Hojas del Excel utilizadas:

- `2 Provincias` → población 2022, mujeres y varones por provincia.
- `12 Edades` → población por grupo de edad y sexo (**total del país**; el
  archivo no incluye el desglose etario de Catamarca).
- `13 Deptos Catamarca` → población 2022 por departamento.
- `1 Totales` → hogares, superficie, densidad y edad mediana.

> **Nota metodológica:** el gráfico de torta de la sección 2 usa los totales de
> Catamarca (hoja `2 Provincias`). El gráfico de barras por edad usa la hoja
> `12 Edades`, que corresponde al total del país; se muestra tal cual surge del
> Excel y así se aclara en la página.

## Foto de portada

Cuesta del Portezuelo, Catamarca — Octavio Campos, CC BY-SA 4.0,
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cuesta_del_Portezuelo,_Catamarca.JPG).

## Despliegue

Sitio estático: se publica en Vercel sin comando de build (la raíz del
repositorio contiene `index.html`).

```bash
vercel --prod
```

## Autor

Mariano Guillamondegui — Trabajo Práctico 2 · IA Generativa.
