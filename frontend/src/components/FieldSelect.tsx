import type { ChangeEvent } from 'react'
import type { FieldDefinition, FieldValue } from '../types'

// Valores internos del <select> para los dos estados que no son una opción
// de la escala. Solo existen dentro de este componente: nunca se guardan.
const EMPTY = ''
const NOT_EVALUABLE = '__notEvaluable__'

type FieldSelectProps = {
  field: FieldDefinition
  // undefined = sin rellenar.
  value: FieldValue | undefined
  onChange: (value: FieldValue | undefined) => void
}

// Desplegable genérico para un campo de la configuración.
// Muestra «Sin rellenar», las opciones de la escala y, si el campo lo permite,
// «No evaluable». Se usa igual para fracturas, imagen y caderas.
function FieldSelect({ field, value, onChange }: FieldSelectProps) {
  // Campo sin escala definida todavía: se muestra desactivado con su aviso.
  if (field.pending) {
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-neutral-700">
          {field.label}
        </span>
        <select
          disabled
          className="w-full rounded border border-neutral-200 bg-neutral-100 px-2 py-1 text-sm text-neutral-400"
        >
          <option>{field.pending}</option>
        </select>
      </label>
    )
  }

  // Traducimos el valor guardado al valor del <select>...
  const selectValue =
    value === undefined
      ? EMPTY
      : value.status === 'notEvaluable'
        ? NOT_EVALUABLE
        : value.value

  // ...y al revés: lo que elige el usuario, a un FieldValue (o undefined).
  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const selected = event.target.value
    if (selected === EMPTY) onChange(undefined)
    else if (selected === NOT_EVALUABLE) onChange({ status: 'notEvaluable' })
    else onChange({ status: 'answered', value: selected })
  }

  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-neutral-700">
        {field.label}
      </span>
      <select
        value={selectValue}
        onChange={handleChange}
        className={`w-full rounded border border-neutral-300 bg-white px-2 py-1 text-sm ${
          value === undefined ? 'text-neutral-400' : 'text-neutral-900'
        }`}
      >
        <option value={EMPTY}>— Sin rellenar —</option>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {field.allowNotEvaluable && (
          <>
            <option disabled>──────────</option>
            <option value={NOT_EVALUABLE}>No evaluable</option>
          </>
        )}
      </select>
    </label>
  )
}

export default FieldSelect
