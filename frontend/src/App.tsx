import { useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import FieldGroup from './components/FieldGroup'
import FractureForm from './components/FractureForm'
import FractureList from './components/FractureList'
import HipSection from './components/HipSection'
import ImageViewer from './components/ImageViewer'
import type { AnnotationShape } from './components/ImageViewer'
import { annotationConfig } from './config/annotationConfig'
import { buildAnnotationExport } from './export/buildAnnotationExport'
import { downloadJson, exportFileName, sha256Hex } from './export/fileUtils'
import { selectionKey } from './types'
import type {
  DrawTarget,
  FieldValue,
  FieldValues,
  FractureBox,
  HipRegions,
  HipSide,
  HipValues,
  Region,
  Selection,
} from './types'

// Caderas sin ningún campo rellenado ni región dibujada (estado inicial).
const EMPTY_HIP_VALUES: HipValues = { right: {}, left: {} }
const EMPTY_HIP_REGIONS: HipRegions = { right: {}, left: {} }

// «Foto» de una imagen sin ninguna anotación (ver annotationSnapshot, al final).
const EMPTY_SNAPSHOT = annotationSnapshot([], {}, EMPTY_HIP_VALUES, EMPTY_HIP_REGIONS)

// Texto del aviso cuando se va a perder trabajo sin exportar.
const UNSAVED_WARNING =
  'Hay anotaciones sin exportar. Si continúas, se perderán. ¿Quieres continuar?'

// Las dos caderas, en el orden en que aparecen en el panel, con sus textos.
// (Siempre lado del paciente.)
const HIP_SIDES: { side: HipSide; title: string; name: string; short: string }[] =
  [
    { side: 'right', title: 'Cadera derecha', name: 'derecha', short: 'D' },
    { side: 'left', title: 'Cadera izquierda', name: 'izquierda', short: 'I' },
  ]

// Imagen abierta por el usuario.
//  - url: dirección temporal que crea el navegador para leer el archivo.
//  - name: nombre del archivo, para enseñarlo en la barra superior.
//  - element: la imagen ya cargada, que es lo que necesita Konva para pintarla.
//  - sha256: huella del contenido del archivo, para el archivo exportado.
type LoadedImage = {
  url: string
  name: string
  element: HTMLImageElement
  sha256: string
}

// Componente principal: reparte la pantalla en tres zonas.
//  - Barra superior con el título y el botón para abrir una imagen.
//  - Zona de la imagen (izquierda, ocupa todo el espacio que sobra).
//  - Panel lateral con los formularios de anotación (derecha, ancho fijo).
function App() {
  // Estado: la imagen abierta, o null si todavía no hay ninguna.
  const [image, setImage] = useState<LoadedImage | null>(null)
  // Cuadros de fractura marcados sobre la imagen actual.
  const [boxes, setBoxes] = useState<FractureBox[]>([])
  // Lo que está seleccionado (una fractura o una región de cadera), o null.
  const [selection, setSelection] = useState<Selection | null>(null)
  // Qué se dibuja al arrastrar sobre la imagen; null = modo «Mover».
  const [drawTarget, setDrawTarget] = useState<DrawTarget | null>(null)
  // Campos de la imagen completa (categoría global AO/OTA...), por id de campo.
  const [imageValues, setImageValues] = useState<FieldValues>({})
  // Campos de cada cadera (Singh, Tönnis...), separados por lado.
  const [hipValues, setHipValues] = useState<HipValues>(EMPTY_HIP_VALUES)
  // Regiones dibujadas en cada cadera, separadas por lado y por campo.
  const [hipRegions, setHipRegions] = useState<HipRegions>(EMPTY_HIP_REGIONS)
  // «Foto» de las anotaciones en el último momento en que estaban a salvo:
  // al abrir la imagen (vacías) o al exportar.
  const [savedSnapshot, setSavedSnapshot] = useState(EMPTY_SNAPSHOT)

  // ¿Hay cambios sin exportar? Comparamos la foto actual con la guardada.
  // Es un dato calculado: no hace falta avisar desde cada función que cambia algo.
  const currentSnapshot = annotationSnapshot(boxes, imageValues, hipValues, hipRegions)
  const hasUnsavedChanges = currentSnapshot !== savedSnapshot

  // Aviso del navegador al cerrar o recargar la pestaña con cambios sin exportar.
  // Solo registramos el oyente mientras haya cambios pendientes.
  useEffect(() => {
    if (!hasUnsavedChanges) return
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      // Con preventDefault el navegador muestra su propio aviso de confirmación.
      // (El texto del aviso lo pone el navegador; no se puede personalizar.)
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Cambia un campo de la imagen. value undefined = vuelve a «sin rellenar».
  function updateImageField(fieldId: string, value: FieldValue | undefined) {
    setImageValues((previous) => withFieldValue(previous, fieldId, value))
  }

  // Cambia un campo de una cadera. Solo se modifica el lado indicado.
  function updateHipField(
    side: HipSide,
    fieldId: string,
    value: FieldValue | undefined,
  ) {
    setHipValues((previous) => ({
      ...previous,
      [side]: withFieldValue(previous[side], fieldId, value),
    }))
  }

  // Guarda la región de un campo en una cadera. Si ya había una, la sustituye:
  // solo existe un hueco por campo y lado.
  function setHipRegion(side: HipSide, fieldId: string, region: Region) {
    setHipRegions((previous) => ({
      ...previous,
      [side]: { ...previous[side], [fieldId]: region },
    }))
  }

  // Borra la región de un campo en una cadera (el valor del campo se mantiene).
  function deleteHipRegion(side: HipSide, fieldId: string) {
    setHipRegions((previous) => {
      const sideRegions = { ...previous[side] } // Copia, no modificamos el original.
      delete sideRegions[fieldId]
      return { ...previous, [side]: sideRegions }
    })
    if (isSelected({ kind: 'hipRegion', side, fieldId })) setSelection(null)
  }

  // ¿Es esta la selección actual? Comparamos por su texto único.
  function isSelected(candidate: Selection): boolean {
    return selection !== null && selectionKey(selection) === selectionKey(candidate)
  }

  // Al terminar de dibujar un cuadro en el visor: según lo que se estaba
  // dibujando, es una fractura nueva o la región de una cadera.
  function handleFinishDrawing(region: Region) {
    if (drawTarget === null) return
    if (drawTarget.kind === 'fracture') {
      // attributes vacío: todos los campos de la fractura empiezan «sin rellenar».
      addBox({ id: crypto.randomUUID(), ...region, attributes: {} })
      // Seguimos en modo «Dibujar fractura»: puede haber varias.
    } else {
      setHipRegion(drawTarget.side, drawTarget.fieldId, region)
      // Cada región es única: al terminarla volvemos al modo «Mover»
      // y la dejamos seleccionada, igual que una fractura recién dibujada.
      setDrawTarget(null)
      setSelection(drawTarget)
    }
  }

  // Añade un cuadro nuevo. Creamos una lista nueva en vez de modificar la
  // anterior: React solo detecta el cambio si el estado es un objeto distinto.
  function addBox(box: FractureBox) {
    setBoxes((previous) => [...previous, box])
    setSelection({ kind: 'fracture', id: box.id }) // Queda seleccionado.
  }

  // Sustituye un cuadro por su versión modificada (tras moverlo o redimensionarlo).
  function updateBox(updated: FractureBox) {
    setBoxes((previous) =>
      previous.map((box) => (box.id === updated.id ? updated : box)),
    )
  }

  // Cambia un campo (lateralidad, grado...) de una fractura.
  // value undefined = el campo vuelve a estar «sin rellenar» (se quita).
  function updateBoxField(
    boxId: string,
    fieldId: string,
    value: FieldValue | undefined,
  ) {
    setBoxes((previous) =>
      previous.map((box) => {
        if (box.id !== boxId) return box
        return {
          ...box,
          attributes: withFieldValue(box.attributes, fieldId, value),
        }
      }),
    )
  }

  // Borra un cuadro: nos quedamos con todos los que tienen otro id.
  function deleteBox(id: string) {
    setBoxes((previous) => previous.filter((box) => box.id !== id))
    if (isSelected({ kind: 'fracture', id })) setSelection(null)
  }

  // Borra lo que esté seleccionado, sea fractura o región.
  function deleteSelected() {
    if (selection === null) return
    if (selection.kind === 'fracture') deleteBox(selection.id)
    else deleteHipRegion(selection.side, selection.fieldId)
  }

  // Atajos de teclado: Supr (o Retroceso) borra lo seleccionado,
  // Esc quita la selección y sale del modo dibujo.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Si se está escribiendo en un campo del formulario, no hacemos nada.
      const target = event.target as HTMLElement
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return

      if (event.key === 'Escape') {
        setSelection(null)
        setDrawTarget(null)
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        deleteSelected()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    // Limpieza: quitamos el oyente antes de poner uno nuevo o al desmontar.
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  // id de la fractura seleccionada (si lo seleccionado es una fractura).
  const selectedFractureId = selection?.kind === 'fracture' ? selection.id : null
  // Fractura seleccionada y su posición en la lista (para el título del formulario).
  const selectedIndex = boxes.findIndex((box) => box.id === selectedFractureId)
  const selectedBox = selectedIndex >= 0 ? boxes[selectedIndex] : null

  // Lista de cuadros para el visor, con su color, su etiqueta y qué hacer
  // cuando se mueven o redimensionan. Primero las regiones de cadera y luego
  // las fracturas: así las fracturas quedan por encima.
  const shapes: AnnotationShape[] = []
  for (const { side, short } of HIP_SIDES) {
    for (const field of annotationConfig.hipFields) {
      const region = hipRegions[side][field.id]
      if (region && field.regionColor) {
        const regionSelection: Selection = { kind: 'hipRegion', side, fieldId: field.id }
        shapes.push({
          key: selectionKey(regionSelection),
          selection: regionSelection,
          region,
          color: field.regionColor,
          label: `${field.regionLabel ?? field.label} ${short}`,
          onChange: (updated) => setHipRegion(side, field.id, updated),
        })
      }
    }
  }
  boxes.forEach((box, index) => {
    const boxSelection: Selection = { kind: 'fracture', id: box.id }
    shapes.push({
      key: selectionKey(boxSelection),
      selection: boxSelection,
      region: { x: box.x, y: box.y, width: box.width, height: box.height },
      color: annotationConfig.fractureColor,
      label: String(index + 1), // Mismo número que en la lista del panel.
      onChange: (updated) => updateBox({ ...box, ...updated }),
    })
  })

  // Color y descripción de lo que se está dibujando, para el visor.
  let drawColor = annotationConfig.fractureColor
  let drawDescription: string | null = null
  if (drawTarget?.kind === 'hipRegion') {
    const field = annotationConfig.hipFields.find(
      (candidate) => candidate.id === drawTarget.fieldId,
    )
    const sideName = HIP_SIDES.find((hip) => hip.side === drawTarget.side)?.name
    drawColor = field?.regionColor ?? drawColor
    drawDescription = `${field?.regionLabel ?? field?.label} (cadera ${sideName})`
  }

  // Descarga un JSON con todo lo anotado en la imagen actual.
  function handleExport() {
    if (!image) return
    const data = buildAnnotationExport(
      {
        image: {
          fileName: image.name,
          sha256: image.sha256,
          width: image.element.width,
          height: image.element.height,
        },
        imageValues,
        boxes,
        hipValues,
        hipRegions,
        exportedAt: new Date().toISOString(),
      },
      annotationConfig,
    )
    downloadJson(data, exportFileName(image.name))
    // Lo exportado ya está a salvo: esta es la nueva foto de referencia.
    setSavedSnapshot(currentSnapshot)
  }

  // Se ejecuta cuando el usuario elige un archivo en el selector.
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return // El usuario cerró el selector sin elegir nada.

    // Liberamos la URL de la imagen anterior para no ocupar memoria.
    if (image) URL.revokeObjectURL(image.url)

    // El archivo no se sube a ningún sitio: el navegador lo lee en local.
    const url = URL.createObjectURL(file)

    // Cargamos la imagen en un elemento <img> en memoria. Cuando termina de
    // cargarse (onload), ya conocemos su tamaño y la guardamos en el estado.
    const element = new window.Image()
    // async: dentro esperamos (await) a que se calcule la huella del archivo.
    element.onload = async () => {
      const sha256 = await sha256Hex(file)
      setImage({ url, name: file.name, element, sha256 })
      // De momento, al abrir otra imagen se descartan las anotaciones de la anterior.
      setBoxes([])
      setSelection(null)
      setDrawTarget(null)
      setImageValues({})
      setHipValues(EMPTY_HIP_VALUES)
      setHipRegions(EMPTY_HIP_REGIONS)
      setSavedSnapshot(EMPTY_SNAPSHOT)
    }
    element.onerror = () => {
      URL.revokeObjectURL(url)
      alert('No se ha podido abrir la imagen. Usa un archivo PNG o JPEG.')
    }
    element.src = url

    // Vaciamos el selector para poder volver a abrir el mismo archivo.
    event.target.value = ''
  }

  return (
    <div className="flex h-screen flex-col bg-neutral-100 text-neutral-900">
      <header className="flex items-center gap-4 border-b border-neutral-300 bg-white px-4 py-3">
        <h1 className="text-lg font-semibold">
          Anotación de radiografías de pelvis
        </h1>

        {/* La <label> hace de botón: al pulsarla abre el selector de archivos.
            El <input> real queda oculto (sr-only) porque su aspecto no se puede cambiar. */}
        <label
          className="cursor-pointer rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          // Antes de abrir el selector: si hay cambios sin exportar, preguntamos.
          // preventDefault cancela la apertura del selector si se responde «Cancelar».
          onClick={(event) => {
            if (hasUnsavedChanges && !window.confirm(UNSAVED_WARNING)) {
              event.preventDefault()
            }
          }}
        >
          Abrir imagen
          <input
            type="file"
            accept="image/png, image/jpeg"
            className="sr-only"
            onChange={handleFileChange}
          />
        </label>

        {image && (
          <span className="truncate text-sm text-neutral-500">{image.name}</span>
        )}

        {/* ml-auto empuja lo que sigue al extremo derecho de la barra */}
        <span className="ml-auto text-sm">
          {hasUnsavedChanges && (
            <span className="font-medium text-amber-700">● Cambios sin exportar</span>
          )}
        </span>
        <button
          type="button"
          onClick={handleExport}
          disabled={!image}
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Exportar anotaciones
        </button>
      </header>

      {/* min-h-0 permite que los hijos tengan su propio scroll dentro del flex */}
      <main className="flex min-h-0 flex-1">
        {/* Zona de la imagen: fondo oscuro, como un visor radiológico.
            key={image.url}: con cada imagen nueva React crea un visor nuevo,
            así el zoom y la posición vuelven a empezar «ajustados a la pantalla». */}
        {image ? (
          <ImageViewer
            key={image.url}
            image={image.element}
            shapes={shapes}
            selectedKey={selection ? selectionKey(selection) : null}
            onSelect={setSelection}
            drawTarget={drawTarget}
            drawColor={drawColor}
            drawDescription={drawDescription}
            onChangeDrawTarget={setDrawTarget}
            onFinishDrawing={handleFinishDrawing}
          />
        ) : (
          <section className="flex min-w-0 flex-1 items-center justify-center bg-neutral-900">
            <p className="text-neutral-400">Ninguna imagen cargada</p>
          </section>
        )}

        {/* Panel lateral: si el contenido no cabe, hace scroll por sí solo */}
        <aside className="w-80 space-y-4 overflow-y-auto border-l border-neutral-300 bg-white p-4">
          <PanelSection title="Fracturas">
            <FractureList
              boxes={boxes}
              selectedId={selectedFractureId}
              onSelect={(id) => setSelection({ kind: 'fracture', id })}
              onDelete={deleteBox}
            />
            {selectedBox && (
              <FractureForm
                box={selectedBox}
                number={selectedIndex + 1}
                fields={annotationConfig.fractureFields}
                onChangeField={(fieldId, value) =>
                  updateBoxField(selectedBox.id, fieldId, value)
                }
              />
            )}
          </PanelSection>
          {/* Campos de la imagen completa: salen de imageFields en la configuración */}
          <PanelSection title="Imagen">
            <FieldGroup
              fields={annotationConfig.imageFields}
              values={imageValues}
              onChangeField={updateImageField}
            />
          </PanelSection>

          {/* Una sección por cadera: campos de hipFields y sus regiones.
              Lado = lado del paciente. */}
          {HIP_SIDES.map(({ side, title }) => (
            <PanelSection key={side} title={title}>
              <HipSection
                fields={annotationConfig.hipFields}
                values={hipValues[side]}
                regions={hipRegions[side]}
                drawingFieldId={
                  drawTarget?.kind === 'hipRegion' && drawTarget.side === side
                    ? drawTarget.fieldId
                    : null
                }
                onChangeField={(fieldId, value) =>
                  updateHipField(side, fieldId, value)
                }
                onStartDrawing={(fieldId) =>
                  setDrawTarget({ kind: 'hipRegion', side, fieldId })
                }
                onCancelDrawing={() => setDrawTarget(null)}
                selectedFieldId={
                  selection?.kind === 'hipRegion' && selection.side === side
                    ? selection.fieldId
                    : null
                }
                onSelectRegion={(fieldId) =>
                  setSelection({ kind: 'hipRegion', side, fieldId })
                }
                onDeleteRegion={(fieldId) => deleteHipRegion(side, fieldId)}
              />
            </PanelSection>
          ))}
        </aside>
      </main>
    </div>
  )
}

// Devuelve una copia de `values` con el campo `fieldId` cambiado.
// Si value es undefined, el campo se quita (vuelve a estar «sin rellenar»).
// Hacemos una copia porque el estado de React no se modifica directamente.
function withFieldValue(
  values: FieldValues,
  fieldId: string,
  value: FieldValue | undefined,
): FieldValues {
  const copy = { ...values }
  if (value === undefined) delete copy[fieldId]
  else copy[fieldId] = value
  return copy
}

// «Foto» de todas las anotaciones convertidas en texto. Si dos fotos son
// iguales, no ha cambiado nada. Es la forma más sencilla de comparar todo el
// estado de una vez. Si una anotación se cambia y se deja como estaba, puede
// salir distinta (el orden de los campos cambia) y avisaría de más: es un
// error «seguro», nunca dejaría de avisar cuando hay cambios reales.
function annotationSnapshot(
  boxes: FractureBox[],
  imageValues: FieldValues,
  hipValues: HipValues,
  hipRegions: HipRegions,
): string {
  return JSON.stringify({ boxes, imageValues, hipValues, hipRegions })
}

// Tipos de las props de PanelSection: un título y el contenido de dentro.
type PanelSectionProps = {
  title: string
  children: ReactNode
}

// Una sección del panel lateral con su título.
// Así no repetimos los mismos estilos en cada sección.
function PanelSection({ title, children }: PanelSectionProps) {
  return (
    <section className="rounded-md border border-neutral-200 p-3">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <div className="text-sm text-neutral-500">{children}</div>
    </section>
  )
}

export default App
