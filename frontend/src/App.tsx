import { useEffect, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import FractureForm from './components/FractureForm'
import FractureList from './components/FractureList'
import ImageViewer from './components/ImageViewer'
import { annotationConfig } from './config/annotationConfig'
import FieldGroup from './components/FieldGroup'
import type {
  FieldValue,
  FieldValues,
  FractureBox,
  HipSide,
  HipValues,
} from './types'

// Caderas sin ningún campo rellenado (estado inicial).
const EMPTY_HIP_VALUES: HipValues = { right: {}, left: {} }

// Imagen abierta por el usuario.
//  - url: dirección temporal que crea el navegador para leer el archivo.
//  - name: nombre del archivo, para enseñarlo en la barra superior.
//  - element: la imagen ya cargada, que es lo que necesita Konva para pintarla.
type LoadedImage = {
  url: string
  name: string
  element: HTMLImageElement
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
  // id del cuadro seleccionado, o null si no hay ninguno.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // Campos de la imagen completa (categoría global AO/OTA...), por id de campo.
  const [imageValues, setImageValues] = useState<FieldValues>({})

  // Cambia un campo de la imagen. value undefined = vuelve a «sin rellenar».
  function updateImageField(fieldId: string, value: FieldValue | undefined) {
    setImageValues((previous) => withFieldValue(previous, fieldId, value))
  }

  // Campos de cada cadera (Singh, Tönnis...), separados por lado.
  const [hipValues, setHipValues] = useState<HipValues>(EMPTY_HIP_VALUES)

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

  // Añade un cuadro nuevo. Creamos una lista nueva en vez de modificar la
  // anterior: React solo detecta el cambio si el estado es un objeto distinto.
  function addBox(box: FractureBox) {
    setBoxes((previous) => [...previous, box])
    setSelectedId(box.id) // El cuadro recién dibujado queda seleccionado.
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
    if (selectedId === id) setSelectedId(null)
  }

  // Atajos de teclado: Supr (o Retroceso) borra el cuadro seleccionado,
  // Esc quita la selección.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Si se está escribiendo en un campo del formulario, no hacemos nada.
      const target = event.target as HTMLElement
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return

      if (event.key === 'Escape') {
        setSelectedId(null)
      } else if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        selectedId !== null
      ) {
        deleteBox(selectedId)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    // Limpieza: quitamos el oyente antes de poner uno nuevo o al desmontar.
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  // Fractura seleccionada y su posición en la lista (para el título del formulario).
  const selectedIndex = boxes.findIndex((box) => box.id === selectedId)
  const selectedBox = selectedIndex >= 0 ? boxes[selectedIndex] : null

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
    element.onload = () => {
      setImage({ url, name: file.name, element })
      // De momento, al abrir otra imagen se descartan las anotaciones de la anterior.
      setBoxes([])
      setSelectedId(null)
      setImageValues({})
      setHipValues(EMPTY_HIP_VALUES)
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
        <label className="cursor-pointer rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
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
            boxes={boxes}
            fractureColor={annotationConfig.fractureColor}
            selectedId={selectedId}
            onAddBox={addBox}
            onUpdateBox={updateBox}
            onSelectBox={setSelectedId}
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
              selectedId={selectedId}
              onSelect={setSelectedId}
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

          {/* Campos de cada cadera: salen de hipFields. Lado = lado del paciente. */}
          <PanelSection title="Cadera derecha">
            <FieldGroup
              fields={annotationConfig.hipFields}
              values={hipValues.right}
              onChangeField={(fieldId, value) =>
                updateHipField('right', fieldId, value)
              }
            />
          </PanelSection>
          <PanelSection title="Cadera izquierda">
            <FieldGroup
              fields={annotationConfig.hipFields}
              values={hipValues.left}
              onChangeField={(fieldId, value) =>
                updateHipField('left', fieldId, value)
              }
            />
          </PanelSection>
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
