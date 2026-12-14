import type { FieldDefinition, FieldValue, FractureBox } from '../types'
import FieldSelect from './FieldSelect'

type FractureFormProps = {
  box: FractureBox
  // Número que se muestra en el título («Fractura 2»).
  number: number
  // Campos a mostrar: vienen de la configuración (fractureFields).
  fields: FieldDefinition[]
  onChangeField: (fieldId: string, value: FieldValue | undefined) => void
}

// Formulario de la fractura seleccionada: un desplegable por cada campo
// configurado. Si se añade un campo al JSON, aparece aquí sin tocar el código.
function FractureForm({ box, number, fields, onChangeField }: FractureFormProps) {
  return (
    <div className="mt-3 space-y-3 border-t border-neutral-200 pt-3">
      <p className="text-xs font-semibold text-neutral-700">Fractura {number}</p>
      {fields.map((field) => (
        <FieldSelect
          key={field.id}
          field={field}
          value={box.attributes[field.id]}
          onChange={(value) => onChangeField(field.id, value)}
        />
      ))}
    </div>
  )
}

export default FractureForm
