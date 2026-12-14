import { useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'

// Imagen abierta por el usuario.
//  - url: dirección temporal que crea el navegador para mostrar el archivo.
//  - name: nombre del archivo, para enseñarlo en la barra superior.
type LoadedImage = {
  url: string
  name: string
}

// Componente principal: reparte la pantalla en tres zonas.
//  - Barra superior con el título y el botón para abrir una imagen.
//  - Zona de la imagen (izquierda, ocupa todo el espacio que sobra).
//  - Panel lateral con los formularios de anotación (derecha, ancho fijo).
function App() {
  // Estado: la imagen abierta, o null si todavía no hay ninguna.
  const [image, setImage] = useState<LoadedImage | null>(null)

  // Se ejecuta cuando el usuario elige un archivo en el selector.
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return // El usuario cerró el selector sin elegir nada.

    // Liberamos la URL de la imagen anterior para no ocupar memoria.
    if (image) URL.revokeObjectURL(image.url)

    // El archivo no se sube a ningún sitio: el navegador lo lee en local.
    setImage({ url: URL.createObjectURL(file), name: file.name })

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
        {/* Zona de la imagen: fondo oscuro, como un visor radiológico */}
        <section className="flex min-w-0 flex-1 items-center justify-center bg-neutral-900 p-4">
          {image ? (
            // object-contain: la imagen se ajusta al espacio sin deformarse.
            <img
              src={image.url}
              alt="Radiografía abierta"
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <p className="text-neutral-400">Ninguna imagen cargada</p>
          )}
        </section>

        {/* Panel lateral: si el contenido no cabe, hace scroll por sí solo */}
        <aside className="w-80 space-y-4 overflow-y-auto border-l border-neutral-300 bg-white p-4">
          <PanelSection title="Fracturas">
            Sin fracturas marcadas.
          </PanelSection>
          <PanelSection title="Categoría global (AO/OTA 61)">
            Pendiente.
          </PanelSection>
          <PanelSection title="Cadera derecha">Pendiente.</PanelSection>
          <PanelSection title="Cadera izquierda">Pendiente.</PanelSection>
        </aside>
      </main>
    </div>
  )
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
