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
  onChangeField: (fieldId: string, value: FieldValue | undefined) => void
  onStartDrawing: (fieldId: string) => void
  onCancelDrawing: () => void
}

// Contenido de la sección de una cadera: por cada campo, su desplegable y,
// si el campo tiene región (regionColor en la configuración), su estado y el
// botón para dibujarla. Se usa igual para la cadera derecha y la izquierda.
function HipSection({
  fields,
  values,
  regions,
  drawingFieldId,
  onChangeField,
  onStartDrawing,
  onCancelDrawing,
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
              onStart={() => onStartDrawing(field.id)}
              onCancel={onCancelDrawing}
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
  onStart: () => void
  onCancel: () => void
}

// Fila bajo el desplegable: muestra de color, si hay región y el botón.
function RegionControls({
  color,
  hasRegion,
  isDrawing,
  onStart,
  onCancel,
}: RegionControlsProps) {
  // Texto del botón según la situación.
  let buttonText = 'Dibujar región'
  if (isDrawing) buttonText = 'Cancelar'
  else if (hasRegion) buttonText = 'Volver a dibujar'

  return (
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-1.5">
        {/* Cuadradito con el color de la región en la imagen */}
        <span
          className="inline-block h-3 w-3 rounded-sm border border-neutral-400"
          style={{ backgroundColor: color }}
        />
        {isDrawing
          ? 'Dibuja la región en la imagen'
          : hasRegion
            ? 'Región marcada'
            : 'Sin región'}
      </span>
      <button
        type="button"
        onClick={isDrawing ? onCancel : onStart}
        className="rounded border border-neutral-300 px-2 py-0.5 text-neutral-700 hover:bg-neutral-100"
      >
        {buttonText}
      </button>
    </div>
  )
}

export default HipSection
