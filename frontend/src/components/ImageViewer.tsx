import { useEffect, useRef, useState } from 'react'
import {
  Image as KonvaImage,
  Label,
  Layer,
  Rect,
  Stage,
  Tag,
  Text,
  Transformer,
} from 'react-konva'
import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { DrawTarget, FractureBox, Region } from '../types'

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

type Point = {
  x: number
  y: number
}

// Región ya dibujada que el visor solo tiene que mostrar (Singh, artrosis...).
// App prepara esta lista con el color y el texto de la etiqueta de cada una.
export type RegionShape = {
  key: string
  region: Region
  color: string
  label: string
}

// Cuadro que se está dibujando: desde dónde se pulsó hasta dónde está ahora el ratón.
// Ambos puntos en coordenadas de la imagen.
type Draft = {
  start: Point
  current: Point
}

// Cuánto cambia el zoom en cada "paso" de la rueda del ratón (10 %).
const ZOOM_STEP = 1.1
// Límites del zoom, para no perder la imagen de vista.
const MIN_SCALE = 0.05
const MAX_SCALE = 20
// Tamaño mínimo (en píxeles de la imagen) para guardar un cuadro.
// Evita crear cuadros diminutos con un simple clic.
const MIN_BOX_SIZE = 5

type ImageViewerProps = {
  image: HTMLImageElement
  boxes: FractureBox[]
  // Color de los cuadros de fractura (viene de la configuración).
  fractureColor: string
  // Regiones de las caderas (Singh, artrosis...). En este paso solo se muestran.
  regions: RegionShape[]
  selectedId: string | null
  // Qué se dibuja al arrastrar; null = modo «Mover».
  drawTarget: DrawTarget | null
  // Color del cuadro mientras se dibuja (depende de lo que se esté dibujando).
  drawColor: string
  // Texto que explica qué se está dibujando, si no es una fractura
  // (p. ej. «Singh (cadera derecha)»). null si no hace falta.
  drawDescription: string | null
  onChangeDrawTarget: (target: DrawTarget | null) => void
  // Se llama al terminar de dibujar un cuadro válido, con su rectángulo.
  onFinishDrawing: (region: Region) => void
  onUpdateBox: (box: FractureBox) => void
  onSelectBox: (id: string | null) => void
}

// Visor de la radiografía: muestra la imagen en un lienzo de Konva y permite
// hacer zoom con la rueda, moverla arrastrando, dibujar cuadros (fracturas y
// regiones de cadera) y seleccionar, mover y redimensionar fracturas.
function ImageViewer({
  image,
  boxes,
  fractureColor,
  regions,
  selectedId,
  drawTarget,
  drawColor,
  drawDescription,
  onChangeDrawTarget,
  onFinishDrawing,
  onUpdateBox,
  onSelectBox,
}: ImageViewerProps) {
  // Si hay algo que dibujar, estamos en modo dibujo; si no, en modo «Mover».
  const isDrawing = drawTarget !== null
  // Referencia al <div> que contiene el lienzo, para medir su tamaño.
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })

  // null significa «ajustada a la pantalla». Mientras sea null, la vista se
  // calcula a partir del tamaño disponible (y se recalcula si la ventana cambia).
  const [view, setView] = useState<View | null>(null)

  const [draft, setDraft] = useState<Draft | null>(null)
  // id del cuadro que se está arrastrando o redimensionando ahora mismo.
  // Mientras tanto ocultamos su etiqueta, que solo se recoloca al soltar.
  const [editingId, setEditingId] = useState<string | null>(null)

  // Referencias a objetos de Konva: el cuadro seleccionado y el «transformador»
  // (las asas para cambiar el tamaño).
  const selectedRectRef = useRef<Konva.Rect>(null)
  const transformerRef = useRef<Konva.Transformer>(null)

  // Solo se puede editar un cuadro en modo «Mover» y si hay uno seleccionado.
  const canEdit = !isDrawing && selectedId !== null

  // Konva no tiene una forma «declarativa» de decirle al transformador qué
  // figura editar: hay que engancharlo a mano cuando cambia la selección.
  // (Así lo indica la documentación de react-konva.)
  useEffect(() => {
    if (canEdit && transformerRef.current && selectedRectRef.current) {
      transformerRef.current.nodes([selectedRectRef.current])
    }
  }, [canEdit, selectedId])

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

  // Posición del ratón convertida a coordenadas de la imagen,
  // o null si no se conoce (por ejemplo, si el ratón está fuera del lienzo).
  function getPointerInImage(event: KonvaEventObject<MouseEvent>): Point | null {
    const pointer = event.target.getStage()?.getPointerPosition()
    if (!pointer) return null
    return {
      x: (pointer.x - currentView.x) / currentView.scale,
      y: (pointer.y - currentView.y) / currentView.scale,
    }
  }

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
    // Solo nos interesa cuando se arrastra el lienzo entero (no otras figuras).
    if (!stage || event.target !== stage) return
    setView({ scale: currentView.scale, x: stage.x(), y: stage.y() })
  }

  // --- Dibujo de cuadros ---

  // Pulsar el ratón: empieza un cuadro (solo en modo dibujo y dentro de la imagen).
  function handleMouseDown(event: KonvaEventObject<MouseEvent>) {
    if (!isDrawing) return
    const point = getPointerInImage(event)
    if (!point || !isInsideImage(point, image)) return
    setDraft({ start: point, current: point })
  }

  // Mover el ratón: actualiza la esquina opuesta del cuadro que se está dibujando.
  function handleMouseMove(event: KonvaEventObject<MouseEvent>) {
    if (!draft) return
    const point = getPointerInImage(event)
    if (!point) return
    // Si el ratón sale de la imagen, el cuadro se queda en el borde.
    setDraft({ start: draft.start, current: clampToImage(point, image) })
  }

  // Soltar el ratón (o salir del lienzo): termina el cuadro y, si es válido,
  // se lo pasa a App, que decide qué es (fractura o región de cadera).
  function finishDrawing() {
    if (!draft) return
    const rect = draftToRect(draft)
    if (rect.width >= MIN_BOX_SIZE && rect.height >= MIN_BOX_SIZE) {
      onFinishDrawing(rect)
    }
    setDraft(null)
  }

  // --- Selección ---

  // Clic en un cuadro (solo en modo «Mover»): lo selecciona.
  function handleBoxClick(event: KonvaEventObject<MouseEvent>, id: string) {
    if (isDrawing) return
    // Evita que el clic llegue también al lienzo (que quitaría la selección).
    event.cancelBubble = true
    onSelectBox(id)
  }

  // Clic en cualquier otra parte del lienzo (modo «Mover»): quita la selección.
  // Konva no lanza este clic si se acaba de arrastrar la imagen.
  function handleStageClick(event: KonvaEventObject<MouseEvent>) {
    if (isDrawing) return
    // Un clic en un asa del transformador no debe quitar la selección.
    if (event.target.getParent()?.getClassName() === 'Transformer') return
    onSelectBox(null)
  }

  // --- Edición: mover y cambiar el tamaño ---

  // Al soltar un cuadro arrastrado: guardamos su nueva posición.
  function handleBoxDragEnd(event: KonvaEventObject<DragEvent>, box: FractureBox) {
    event.cancelBubble = true // Que el lienzo no lo tome por un arrastre de la imagen.
    setEditingId(null)
    const node = event.target
    const updated = clampBoxToImage({ ...box, x: node.x(), y: node.y() }, image)
    // Recolocamos la figura a mano: si el valor ajustado coincide con el que
    // ya había en el estado, React no vería cambios y el cuadro se quedaría fuera.
    node.position({ x: updated.x, y: updated.y })
    onUpdateBox(updated)
  }

  // Al soltar un asa del transformador: guardamos el nuevo tamaño.
  // El transformador no cambia width/height, sino la escala de la figura.
  // Convertimos esa escala en un ancho y un alto nuevos y la dejamos en 1.
  function handleTransformEnd(box: FractureBox) {
    setEditingId(null)
    const node = selectedRectRef.current
    if (!node) return

    const width = node.width() * node.scaleX()
    const height = node.height() * node.scaleY()
    const updated = clampBoxToImage(
      { ...box, x: node.x(), y: node.y(), width, height },
      image,
    )
    // Igual que al arrastrar: dejamos la figura exactamente como el valor guardado.
    node.setAttrs({
      x: updated.x,
      y: updated.y,
      width: updated.width,
      height: updated.height,
      scaleX: 1,
      scaleY: 1,
    })
    onUpdateBox(updated)
  }

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 flex-1 overflow-hidden bg-neutral-900 ${
        isDrawing ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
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
          draggable={!isDrawing}
          onWheel={handleWheel}
          onDragEnd={handleDragEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={finishDrawing}
          onMouseLeave={finishDrawing}
          onClick={handleStageClick}
        >
          <Layer>
            <KonvaImage image={image} />

            {/* Regiones de las caderas (Singh, artrosis), cada una con su color.
                En este paso solo se muestran: listening={false} hace que los
                clics las atraviesen. Van antes que las fracturas: quedan debajo. */}
            {regions.map((shape) => (
              <Rect
                key={shape.key}
                {...shape.region}
                stroke={shape.color}
                strokeWidth={2}
                strokeScaleEnabled={false}
                fill={hexToRgba(shape.color, 0.08)}
                listening={false}
              />
            ))}

            {/* Cuadros de fractura ya guardados. Todos con el color de fractura;
                el seleccionado se distingue por el borde más grueso y el
                relleno más intenso (no por el color, que indica el tipo). */}
            {boxes.map((box) => {
              const isSelected = box.id === selectedId
              return (
                <Rect
                  key={box.id}
                  // Solo el cuadro seleccionado tiene referencia (para el transformador).
                  ref={isSelected ? selectedRectRef : undefined}
                  draggable={isSelected && !isDrawing}
                  onDragStart={() => setEditingId(box.id)}
                  onDragEnd={(event) => handleBoxDragEnd(event, box)}
                  onTransformStart={() => setEditingId(box.id)}
                  onTransformEnd={() => handleTransformEnd(box)}
                  x={box.x}
                  y={box.y}
                  width={box.width}
                  height={box.height}
                  stroke={fractureColor}
                  strokeWidth={isSelected ? 4 : 2}
                  // El grosor del borde no cambia con el zoom.
                  strokeScaleEnabled={false}
                  // Relleno semitransparente del mismo color. Además permite
                  // hacer clic dentro del cuadro y no solo en su borde.
                  fill={hexToRgba(fractureColor, isSelected ? 0.25 : 0.08)}
                  onClick={(event) => handleBoxClick(event, box.id)}
                />
              )
            })}

            {/* Etiquetas, encima de la esquina superior izquierda de cada cuadro.
                Van después de todos los cuadros para quedar por encima.
                Primero las de las regiones («Singh D»...) y luego las de las
                fracturas (su número). */}
            {regions.map((shape) => (
              <BoxLabel
                key={shape.key}
                x={shape.region.x}
                y={shape.region.y}
                text={shape.label}
                color={shape.color}
                scale={currentView.scale}
              />
            ))}
            {boxes.map((box, index) =>
              box.id === editingId ? null : (
                <BoxLabel
                  key={box.id}
                  x={box.x}
                  y={box.y}
                  text={String(index + 1)}
                  color={fractureColor}
                  scale={currentView.scale}
                />
              ),
            )}

            {/* Asas para cambiar el tamaño del cuadro seleccionado */}
            {canEdit && (
              <Transformer
                ref={transformerRef}
                rotateEnabled={false} // Los cuadros de detección no se giran.
                flipEnabled={false} // No se puede «dar la vuelta» al cuadro.
                keepRatio={false} // Ancho y alto se cambian por separado.
                ignoreStroke // El borde no cuenta para el tamaño.
                // Impide hacer el cuadro más pequeño que 5 px de pantalla.
                boundBoxFunc={(oldBox, newBox) =>
                  newBox.width < 5 || newBox.height < 5 ? oldBox : newBox
                }
              />
            )}

            {/* Cuadro que se está dibujando ahora mismo (discontinuo) */}
            {draft && (
              <Rect
                {...draftToRect(draft)}
                stroke={drawColor}
                strokeWidth={2}
                strokeScaleEnabled={false}
                dash={[6, 4]}
              />
            )}
          </Layer>
        </Stage>
      )}

      {/* Herramientas, en la esquina superior izquierda */}
      <div className="absolute top-3 left-3 flex flex-col items-start gap-2">
        <div className="flex overflow-hidden rounded bg-white/90 text-xs font-medium">
          <ModeButton active={!isDrawing} onClick={() => onChangeDrawTarget(null)}>
            Mover
          </ModeButton>
          <ModeButton
            active={drawTarget?.kind === 'fracture'}
            onClick={() => onChangeDrawTarget({ kind: 'fracture' })}
          >
            Dibujar fractura
          </ModeButton>
        </div>

        {/* Aviso cuando se está dibujando una región de cadera */}
        {drawDescription && (
          <div
            className="rounded px-2 py-1 text-xs font-medium text-neutral-900"
            style={{ backgroundColor: drawColor }}
          >
            Dibujando: {drawDescription} · Esc para cancelar
          </div>
        )}
      </div>

      {/* Zoom, en la esquina superior derecha */}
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

type ModeButtonProps = {
  active: boolean
  onClick: () => void
  children: string
}

// Botón de la barra de herramientas. El activo se resalta en azul.
function ModeButton({ active, onClick, children }: ModeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1 ${
        active ? 'bg-blue-600 text-white' : 'text-neutral-900 hover:bg-white'
      }`}
    >
      {children}
    </button>
  )
}

// Alto de la etiqueta en píxeles de pantalla: tamaño de letra + relleno arriba y abajo.
const LABEL_FONT_SIZE = 12
const LABEL_PADDING = 3
const LABEL_HEIGHT = LABEL_FONT_SIZE + LABEL_PADDING * 2

type BoxLabelProps = {
  // Esquina superior izquierda del cuadro, en coordenadas de la imagen.
  x: number
  y: number
  text: string
  color: string
  // Zoom actual: la etiqueta se escala al revés para verse siempre igual de grande.
  scale: number
}

// Etiqueta pequeña (fondo de color y texto oscuro) pegada encima de un cuadro.
function BoxLabel({ x, y, text, color, scale }: BoxLabelProps) {
  return (
    <Label
      x={x}
      y={y}
      // Escala inversa al zoom: si la imagen se ve al doble, la etiqueta se
      // encoge a la mitad, y en pantalla mantiene siempre el mismo tamaño.
      scaleX={1 / scale}
      scaleY={1 / scale}
      // Subimos la etiqueta su propia altura para que quede encima del cuadro.
      offsetY={LABEL_HEIGHT}
      listening={false}
    >
      <Tag fill={color} />
      <Text
        text={text}
        fontSize={LABEL_FONT_SIZE}
        padding={LABEL_PADDING}
        fill="#111111"
        fontStyle="bold"
      />
    </Label>
  )
}

// Convierte un color «#rrggbb» en «rgba(r, g, b, alpha)», es decir, el mismo
// color con transparencia (alpha: 0 = invisible, 1 = opaco).
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Convierte el cuadro en dibujo (dos esquinas) en x, y, ancho y alto.
// Math.min/abs hacen que funcione aunque se arrastre hacia arriba o a la izquierda.
function draftToRect(draft: Draft) {
  return {
    x: Math.min(draft.start.x, draft.current.x),
    y: Math.min(draft.start.y, draft.current.y),
    width: Math.abs(draft.current.x - draft.start.x),
    height: Math.abs(draft.current.y - draft.start.y),
  }
}

function isInsideImage(point: Point, image: HTMLImageElement): boolean {
  return (
    point.x >= 0 && point.y >= 0 && point.x <= image.width && point.y <= image.height
  )
}

function clampToImage(point: Point, image: HTMLImageElement): Point {
  return {
    x: clamp(point.x, 0, image.width),
    y: clamp(point.y, 0, image.height),
  }
}

// Ajusta un cuadro para que no se salga de la imagen:
// primero recorta el tamaño si es mayor que la imagen y luego lo desplaza dentro.
function clampBoxToImage(box: FractureBox, image: HTMLImageElement): FractureBox {
  const width = Math.min(box.width, image.width)
  const height = Math.min(box.height, image.height)
  return {
    ...box,
    width,
    height,
    x: clamp(box.x, 0, image.width - width),
    y: clamp(box.y, 0, image.height - height),
  }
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
