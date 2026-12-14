import type { ReactNode } from 'react'

// Componente principal: reparte la pantalla en tres zonas.
//  - Barra superior con el título.
//  - Zona de la imagen (izquierda, ocupa todo el espacio que sobra).
//  - Panel lateral con los formularios de anotación (derecha, ancho fijo).
// De momento no hay lógica: solo la estructura visual.
function App() {
  return (
    <div className="flex h-screen flex-col bg-neutral-100 text-neutral-900">
      <header className="border-b border-neutral-300 bg-white px-4 py-3">
        <h1 className="text-lg font-semibold">
          Anotación de radiografías de pelvis
        </h1>
      </header>

      {/* min-h-0 permite que los hijos tengan su propio scroll dentro del flex */}
      <main className="flex min-h-0 flex-1">
        {/* Zona de la imagen: fondo oscuro, como un visor radiológico */}
        <section className="flex flex-1 items-center justify-center bg-neutral-900">
          <p className="text-neutral-400">Ninguna imagen cargada</p>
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
