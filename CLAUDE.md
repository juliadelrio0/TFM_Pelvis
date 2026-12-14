# CLAUDE.md — TFM Pelvis

Este archivo da contexto a Claude Code sobre el proyecto y fija las reglas de trabajo.
Léelo entero antes de hacer cualquier cosa en este repositorio. Si algo de lo que se te
pide choca con estas reglas, avísame antes de continuar.

## 1. Qué es este proyecto

Trabajo Fin de Máster de Julia del Río (Máster en Ingeniería Informática, Universidad de
Málaga), tutorizado por Rafael M. Luque Baena e Ismael Navas Delgado. Título:
*Anotación y análisis automático de radiografías de pelvis con aprendizaje profundo*.

Se enmarca en un proyecto de investigación con el Hospital Regional Universitario de
Málaga (HRUM). Este repositorio contiene **todo** el TFM y tiene dos partes:

1. **Herramienta web de anotación** (parte actual). El personal clínico sube
   radiografías 2D de pelvis y anota:
   - Fracturas mediante cuadros delimitadores (bounding boxes), con el grado de cada una.
   - Una categoría global de fractura por imagen (clasificación AO/OTA 2018 del anillo
     pélvico: A, B o C).
   - Regiones de interés (ROI) del fémur proximal / cadera, con el índice de Singh
     (1 a 6) y el grado de artrosis (escala de Tönnis, 0 a 3).
   - Campos desplegables configurables (por ejemplo, posible causa o evidencia
     encontrada) que la radióloga puede ampliar **sin tocar el código**.
   - Las anotaciones se guardan de forma estructurada y se exportan en un formato
     estándar para entrenar modelos.
2. **Modelos de aprendizaje profundo** (parte posterior). Detección de fracturas
   (p. ej. YOLO, Faster R-CNN) y clasificación de la categoría global, del índice de
   Singh y del grado de artrosis (CNN preentrenadas). Metodología CRISP-DM.

**Objetivo inmediato:** una primera versión de la interfaz de anotación para enseñarla a
la médica y recoger su opinión (qué falta, qué cambiar, cómo la ve). Prioriza que sea
clara y usable sobre que esté completa.

La herramienta es de apoyo al profesional; nunca sustituye la valoración radiológica.

### Conceptos del dominio que debes respetar

- Usa la terminología clínica correcta: anillo pélvico (AO/OTA 61), acetábulo
  (AO/OTA 62), fémur proximal, lateralidad (izquierda/derecha).
- Singh y artrosis se anotan **por lado** (cada cadera por separado).
- El índice de Singh es un descriptor semicuantitativo del patrón trabecular, no un
  diagnóstico de osteoporosis.
- Distingue siempre entre valor **ausente**, **negativo** y **no evaluable**
  (p. ej. una cadera con prótesis puede ser «no evaluable» para Singh). No los mezcles
  en el modelo de datos ni en la interfaz.
- Una imagen puede tener varias fracturas y etiquetas múltiples.
- Los datos son **seudonimizados**, no «anónimos». No uses la palabra «anónimo».

## 2. Cómo trabajamos (lo más importante)

Quiero aprender y entender todo lo que hay en este repositorio. La IA es una
herramienta, no quien hace el TFM por mí.

1. **Primero un plan, después código.** Antes de escribir o modificar código, explícame
   qué vas a hacer, qué archivos vas a tocar y por qué. Espera a que te diga «OK» antes
   de empezar.
2. **Pasos pequeños.** Un cambio cada vez, que se pueda revisar en pocos minutos. Nada
   de generar media aplicación de golpe.
3. **Explica cada cambio.** Al terminar un paso, resume qué has hecho y por qué, y
   explica los conceptos nuevos (de React, del backend, de Git...) como a alguien que
   está aprendiendo. Si hay una alternativa razonable, menciónala.
4. **Nada de código que no pueda entender.** Prefiere soluciones simples y legibles a
   soluciones «listas». Si algo es complejo, divídelo y explícalo.
5. **Si no sabes algo, dilo.** No inventes APIs, versiones de librerías ni datos
   clínicos. Si dudas de cómo funciona una librería, consulta su documentación o
   pregúntame.
6. **No te salgas de la tarea.** Si ves algo mejorable fuera de lo que te he pedido,
   apúntalo y coméntamelo, pero no lo cambies sin permiso.

## 3. Decisiones de tecnología

Las decisiones de tecnología las tomo yo. Cuando haya que elegir (librería, base de
datos, formato, estructura de carpetas...), preséntame 2 o 3 opciones con ventajas e
inconvenientes y una recomendación, y espera mi respuesta.

Ya decidido:
- **Frontend:** React + TypeScript, construido con Vite.
- **Dibujo sobre la imagen:** react-konva.
- **Estilos:** Tailwind CSS.
- **Archivo de configuración** (escalas y desplegables): JSON.
- **Guardado de anotaciones en la demo:** JSON propio, descargable desde el navegador.
- **Control de versiones:** Git + GitHub.

Estas decisiones se pueden revisar si en la práctica no funcionan bien.

Pendiente (pregúntame antes de dar nada por hecho):
- **Backend:** más adelante; probablemente Python con FastAPI, sin confirmar.
- Base de datos / almacenamiento de anotaciones.
- Formato estándar de exportación para entrenar modelos (p. ej. COCO, YOLO): en la
  parte 2, como conversor desde el JSON propio.
- **Docker:** más adelante.

Cuando se tome una decisión, propón añadirla a esta sección.

## 4. Git y ramas

- **Nunca trabajes en `main`.** `main` solo recibe cambios mediante Pull Request.
- **Una rama por tarea grande**, creada desde `main` actualizado. Una rama corresponde a
  un bloque de trabajo con sentido propio (p. ej. toda la anotación de fracturas), no a
  cada pequeño cambio. Dentro de la rama, **un commit por cada paso pequeño**, con un
  mensaje que explique qué se ha hecho, para que el historial cuente cómo avanzó.
  No propongas abrir una rama nueva para cada paso: si dudas de si algo merece rama
  propia, pregúntame.
  - `feature/<descripcion-corta>` para funcionalidades nuevas
    (p. ej. `feature/fracture-annotation`).
  - `fix/<descripcion-corta>` para corregir errores.
  - `docs/<descripcion-corta>` para documentación.
- Antes de empezar una tarea, comprueba en qué rama estamos. Si estamos en `main`,
  propón el comando para crear la rama y espera a que lo ejecute yo o te dé permiso.
- **No hagas `git commit` ni `git push`.** Cuando un paso esté listo, propón un mensaje
  de commit claro (en inglés, en imperativo, p. ej. «Add global category form») y yo
  hago el commit.
- Nunca uses comandos destructivos (`git reset --hard`, `git push --force`,
  `git clean`, borrar ramas) ni reescribas el historial.
- La integración en `main` es por Pull Request y la reviso yo. Puedes ayudarme a
  redactar la descripción del PR.

## 5. Datos de pacientes y privacidad (no negociable)

- **Nunca** subas al repositorio imágenes, DICOM, exportaciones ni ningún dato de
  pacientes reales, aunque estén seudonimizados.
- Los datos reales viven fuera del control de versiones, en la carpeta local `data/`,
  que está en `.gitignore`. No leas, abras, copies ni muestres el contenido de `data/`:
  no se pueden enviar imágenes ni datos clínicos a servicios de IA externos, y tú eres
  uno.
- Para desarrollar y hacer la demo usa **solo** imágenes de ejemplo sin datos reales
  en `samples/`: de momento, imágenes de prueba generadas (no hace falta que sean
  radiografías de verdad para probar la interfaz) y, más adelante, radiografías de
  dominio público cuya licencia lo permita, que elegiré yo.
- No escribas nombres, NHC, fechas de nacimiento ni otros identificadores en código,
  tests, comentarios ni datos de ejemplo.
- Nada de secretos (contraseñas, tokens, claves) en el código: van en un `.env` local,
  también en `.gitignore`. Si hace falta, crea un `.env.example` sin valores reales.
- Si detectas que algo de lo anterior está a punto de entrar en un commit, avísame.

## 6. Estructura del repositorio (propuesta, a confirmar)

```
frontend/   Aplicación React de anotación
backend/    Servidor/API (tecnología pendiente)
models/     Parte 2: preparación de datos, entrenamiento y evaluación
docs/       Documentación, decisiones y manual de uso
samples/    Imágenes de ejemplo SIN datos reales
data/       Datos reales locales (en .gitignore, nunca en el repo)
```

`notas.md` (en la raíz) son mis notas personales y está en `.gitignore`. Puedes leerlo
y, si te lo pido, añadir dudas o decisiones, pero nunca lo subas ni metas datos de
pacientes.

No crees carpetas nuevas de nivel superior sin consultarlo.

## 7. Calidad

- Idioma: nombres de variables, funciones, archivos, ramas y mensajes de commit en
  **inglés** (p. ej. `singhIndex`, `fractureBox`). Comentarios, documentación y todos
  los textos de la interfaz que ve la médica, en **español**.
- Cada carpeta principal tendrá un README con cómo instalar y ejecutar esa parte.
- Si añades una dependencia, explica para qué sirve y por qué esa y no otra.
- Cuando haya tests, ejecútalos antes de dar un paso por terminado y dime el resultado
  real, también si fallan.
- Los campos configurables (desplegables, escalas) deben vivir en un archivo de
  configuración o en la base de datos, no escritos a mano dentro de los componentes.

## 8. Resumen rápido: qué puedes y qué no

| Puedes | No puedes |
|---|---|
| Leer el código del repo y proponer planes | Escribir código sin un plan aprobado |
| Editar archivos tras mi OK, en la rama de la tarea | Trabajar en `main` |
| Proponer comandos, mensajes de commit y textos de PR | Hacer `commit`, `push` o merge |
| Ejecutar el proyecto y los tests en local | Comandos destructivos de Git o del sistema |
| Proponer tecnologías con pros y contras | Elegir tecnología o añadir dependencias sin preguntar |
| Usar imágenes de `samples/` | Leer o subir nada de `data/` ni datos de pacientes |
