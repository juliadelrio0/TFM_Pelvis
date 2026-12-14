import type { FieldDefinition, FieldValue, FieldValues, Region } from '../types'
import FieldSelect from './FieldSelect'

type HipSectionProps = {
  // Campos de cada cadera (vienen de hipFields en la configuración).
  fields: FieldDefinition[]
  // Valores de esta cadera, por id de campo.
  values: FieldValues
  // Regiones dibujadas en esta cadera, por id de campo.
  regions: Record<string, Region>
  // id del campo cuya región se está dibujando ahora en esta cadera, o null.
  drawingFieldId: string | null
  // id del campo cuya región está seleccionada en esta cadera, o null.
  selectedFieldId: string | null
  onChangeField: (fieldId: string, value: FieldValue | undefined) => void
  onStartDrawing: (fieldId: string) => void
  onCancelDrawing: () => void
  onSelectRegion: (fieldId: string) => void
  onDeleteRegion: (fieldId: string) => void
}

// Contenido de la sección de una cadera: por cada campo, su desplegable y,
// si el campo tiene región (regionColor en la configuración), su estado y sus
// botones. Se usa igual para la cadera derecha y la izquierda.
function HipSection({
  fields,
  values,
  regions,
  drawingFieldId,
  selectedFieldId,
  onChangeField,
  onStartDrawing,
  onCancelDrawing,
  onSelectRegion,
  onDeleteRegion,
}: HipSectionProps) {
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <div key={field.id} className="space-y-1">
          <FieldSelect
            field={field}
            value={values[field.id]}
            onChange={(value) => onChangeField(field.id, value)}
          />
          {field.regionColor && (
            <RegionControls
              color={field.regionColor}
              hasRegion={regions[field.id] !== undefined}
              isDrawing={drawingFieldId === field.id}
              isSelected={selectedFieldId === field.id}
              onStart={() => onStartDrawing(field.id)}
              onCancel={onCancelDrawing}
              onSelect={() => onSelectRegion(field.id)}
              onDelete={() => onDeleteRegion(field.id)}
            />
          )}
        </div>
      ))}
    </div>
  )
}

type RegionControlsProps = {
  color: string
  hasRegion: boolean
  isDrawing: boolean
  isSelected: boolean
  onStart: () => void
  onCancel: () => void
  onSelect: () => void
  onDelete: () => void
}

// Fila bajo el desplegable: muestra de color, estado de la región y botones.
// Si la región existe, pulsar «Región marcada» la selecciona en la imagen.
function RegionControls({
  color,
  hasRegion,
  isDrawing,
  isSelected,
  onStart,
  onCancel,
  onSelect,
  onDelete,
}: RegionControlsProps) {
  // Cuadradito con el color de la región en la imagen.
  const swatch = (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-sm border border-neutral-400"
      style={{ backgroundColor: color }}
    />
  )
  const buttonClass =
    'rounded border border-neutral-300 px-2 py-0.5 text-neutral-700 hover:bg-neutral-100'

  // Mientras se dibuja: aviso y botón para cancelar.
  if (isDrawing) {
    return (
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5">
          {swatch} Dibuja la región en la imagen
        </span>
        <button type="button" onClick={onCancel} className={buttonClass}>
          Cancelar
        </button>
      </div>
    )
  }

  // Sin región: solo el botón para dibujarla.
  if (!hasRegion) {
    return (
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5">{swatch} Sin región</span>
        <button type="button" onClick={onStart} className={buttonClass}>
          Dibujar región
        </button>
      </div>
    )
  }

  // Con región: se puede seleccionar, volver a dibujar o borrar.
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded px-1 text-xs ${
        isSelected ? 'bg-blue-100 text-blue-900' : ''
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex items-center gap-1.5 hover:underline"
      >
        {swatch} Región marcada
      </button>
      <span className="flex gap-1">
        <button type="button" onClick={onStart} className={buttonClass}>
          Volver a dibujar
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded px-2 py-0.5 text-red-600 hover:bg-red-50"
        >
          Borrar
        </button>
      </span>
    </div>
  )
}

export default HipSection
