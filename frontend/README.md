# Frontend: herramienta de anotación

Aplicación web en React + TypeScript para anotar radiografías 2D de pelvis.
Se construye con [Vite](https://vite.dev/).

> Para desarrollar se usan solo imágenes de ejemplo de `samples/`, sin datos reales.

## Requisitos

- Node.js 20.19 o superior, o 22.12 o superior (lo que pide Vite).
- npm (viene con Node.js).

Para comprobar las versiones instaladas:

```bash
node --version
npm --version
```

## Instalación

Desde la carpeta `frontend/`:

```bash
npm install
```

Esto descarga las dependencias en `node_modules/` (no se sube al repositorio).

## Ejecución en desarrollo

```bash
npm run dev
```

Abre en el navegador la dirección que aparece en la terminal
(normalmente `http://localhost:5173`). Al guardar un archivo, la página se actualiza sola.

## Otros comandos

| Comando | Qué hace |
|---|---|
| `npm run build` | Comprueba los tipos de TypeScript y genera la versión final en `dist/` |
| `npm run preview` | Sirve en local la versión generada en `dist/` |
| `npm run lint` | Revisa el código en busca de errores habituales (con oxlint) |

## Configurar los campos de anotación

Los desplegables (lateralidad, grado, categoría AO/OTA, Singh, Tönnis...) se definen en
`src/config/annotationConfig.json`, no en los componentes. Para añadir o cambiar un campo
u opción basta con editar ese archivo:

- `fractureFields`: campos de cada fractura; `imageFields`: de la imagen;
  `hipFields`: de cada cadera.
- Cada campo tiene `id` (clave interna, en inglés, no cambiarla una vez usada), `label`
  (texto visible), `allowNotEvaluable` y `options`.
- Cada opción tiene `value` (código que se guarda) y `label` (texto visible). Si la opción
  indica ausencia del hallazgo, se marca con `"negative": true`.
- Si un campo tiene `pending`, se muestra desactivado con ese aviso.
- `fractureColor`: color de los cuadros de fractura (formato `#rrggbb`).
- En `hipFields`, un campo con `regionColor` permite dibujar su región en cada cadera,
  con ese color; `regionLabel` es el nombre corto de su etiqueta en la imagen.

## Estructura

```
index.html        Página HTML en la que se monta la aplicación
src/main.tsx      Punto de entrada: monta el componente App en la página
src/App.tsx       Componente principal
src/index.css     Estilos globales: carga Tailwind CSS
src/types.ts      Tipos de datos de las anotaciones (p. ej. FractureBox)
src/config/       Configuración de los campos anotables (annotationConfig.json)
src/components/   Componentes de la interfaz (p. ej. ImageViewer, el visor con zoom)
public/           Archivos que se sirven tal cual (p. ej. el icono)
vite.config.ts    Configuración de Vite
tsconfig*.json    Configuración de TypeScript
```
