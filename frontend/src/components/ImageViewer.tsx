import { useEffect, useRef, useState } from 'react'
import { Image as KonvaImage, Layer, Stage } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'

// Vista actual del lienzo:
//  - scale: zoom (1 = tamaño real de la imagen, 0.5 = la mitad...).
//  - x, y: dónde está la esquina superior izquierda de la imagen, en píxeles de pantalla.
type View = {
  scale: number
  x: number
  y: number
}

type Size = {
  width: number
  height: number
}

// Cuánto cambia el zoom en cada "paso" de la rueda del ratón (10 %).
const ZOOM_STEP = 1.1
// Límites del zoom, para no perder la imagen de vista.
const MIN_SCALE = 0.05
const MAX_SCALE = 20

type ImageViewerProps = {
  image: HTMLImageElement
}

// Visor de la radiografía: muestra la imagen en un lienzo de Konva y permite
// hacer zoom con la rueda del ratón y moverla arrastrando.
function ImageViewer({ image }: ImageViewerProps) {
  // Referencia al <div> que contiene el lienzo, para medir su tamaño.
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })

  // null significa «ajustada a la pantalla». Mientras sea null, la vista se
  // calcula a partir del tamaño disponible (y se recalcula si la ventana cambia).
  const [view, setView] = useState<View | null>(null)

  // Medimos el contenedor al montarlo y cada vez que cambia de tamaño.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setSize({ width, height })
    })
    observer.observe(container)

    // Al desmontar el componente dejamos de observar.
    return () => observer.disconnect()
  }, [])

  const currentView = view ?? fitToScreen(image, size)

  // Zoom con la rueda, manteniendo fijo el punto que está bajo el ratón.
  // Basado en el ejemplo «Zooming relative to pointer» de la documentación de Konva.
  function handleWheel(event: KonvaEventObject<WheelEvent>) {
    event.evt.preventDefault() // Evita que la página haga scroll.

    const pointer = event.target.getStage()?.getPointerPosition()
    if (!pointer) return

    // Punto de la imagen (en píxeles de la imagen) que está bajo el ratón.
    const pointInImage = {
      x: (pointer.x - currentView.x) / currentView.scale,
      y: (pointer.y - currentView.y) / currentView.scale,
    }

    // Rueda hacia arriba (deltaY negativo) = acercar; hacia abajo = alejar.
    const zoomIn = event.evt.deltaY < 0
    const newScale = clamp(
      zoomIn ? currentView.scale * ZOOM_STEP : currentView.scale / ZOOM_STEP,
      MIN_SCALE,
      MAX_SCALE,
    )

    // Recolocamos la imagen para que ese mismo punto siga bajo el ratón.
    setView({
      scale: newScale,
      x: pointer.x - pointInImage.x * newScale,
      y: pointer.y - pointInImage.y * newScale,
    })
  }

  // Al soltar tras arrastrar, guardamos la nueva posición.
  function handleDragEnd(event: KonvaEventObject<DragEvent>) {
    const stage = event.target.getStage()
    // Solo nos interesa cuando se arrastra el lienzo entero (no otras figuras futuras).
    if (!stage || event.target !== stage) return
    setView({ scale: currentView.scale, x: stage.x(), y: stage.y() })
  }

  return (
    <div
      ref={containerRef}
      className="relative min-w-0 flex-1 cursor-grab overflow-hidden bg-neutral-900 active:cursor-grabbing"
    >
      {/* El lienzo solo se dibuja cuando ya sabemos cuánto mide el contenedor */}
      {size.width > 0 && (
        <Stage
          width={size.width}
          height={size.height}
          scaleX={currentView.scale}
          scaleY={currentView.scale}
          x={currentView.x}
          y={currentView.y}
          draggable
          onWheel={handleWheel}
          onDragEnd={handleDragEnd}
        >
          <Layer>
            <KonvaImage image={image} />
          </Layer>
        </Stage>
      )}

      {/* Controles superpuestos en la esquina superior derecha */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <span className="rounded bg-black/60 px-2 py-1 text-xs text-white">
          {Math.round(currentView.scale * 100)} %
        </span>
        <button
          type="button"
          onClick={() => setView(null)}
          className="rounded bg-white/90 px-2 py-1 text-xs font-medium text-neutral-900 hover:bg-white"
        >
          Ajustar a la pantalla
        </button>
      </div>
    </div>
  )
}

// Calcula la vista que hace caber la imagen entera, centrada, con un pequeño margen.
function fitToScreen(image: HTMLImageElement, size: Size): View {
  if (size.width === 0 || size.height === 0) return { scale: 1, x: 0, y: 0 }

  const margin = 0.95
  const scale =
    Math.min(size.width / image.width, size.height / image.height) * margin

  return {
    scale,
    x: (size.width - image.width * scale) / 2,
    y: (size.height - image.height * scale) / 2,
  }
}

// Limita un número a un rango [min, max].
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export default ImageViewer
