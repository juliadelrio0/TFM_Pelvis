import type { FieldDefinition, FieldValue, FieldValues } from '../types'
import FieldSelect from './FieldSelect'

type FieldGroupProps = {
  // Campos a mostrar (vienen de la configuración).
  fields: FieldDefinition[]
  // Valores actuales, por id de campo. Un campo que no aparece está «sin rellenar».
  values: FieldValues
  onChangeField: (fieldId: string, value: FieldValue | undefined) => void
}

// Grupo de desplegables: uno por cada campo configurado.
// Se usa para los campos de la imagen y para los de cada cadera.
function FieldGroup({ fields, values, onChangeField }: FieldGroupProps) {
  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <FieldSelect
          key={field.id}
          field={field}
          value={values[field.id]}
          onChange={(value) => onChangeField(field.id, value)}
        />
      ))}
    </div>
  )
}

export default FieldGroup
