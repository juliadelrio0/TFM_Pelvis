import type { FractureBox } from '../types'

type FractureListProps = {
  boxes: FractureBox[]
  selectedId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}

// Lista de fracturas marcadas, para el panel lateral.
// Pulsar una fractura la selecciona (también en la imagen); «Borrar» la elimina.
function FractureList({ boxes, selectedId, onSelect, onDelete }: FractureListProps) {
  if (boxes.length === 0) {
    return <p>Sin fracturas marcadas.</p>
  }

  return (
    <ul className="space-y-1">
      {boxes.map((box, index) => {
        const isSelected = box.id === selectedId
        return (
          <li
            key={box.id}
            className={`flex items-center justify-between rounded px-2 py-1 ${
              isSelected ? 'bg-blue-100 text-blue-900' : 'hover:bg-neutral-100'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(box.id)}
              className="flex-1 text-left"
            >
              {/* El número es la posición en la lista: cambia si se borra una anterior */}
              Fractura {index + 1}
            </button>
            <button
              type="button"
              onClick={() => onDelete(box.id)}
              className="rounded px-2 text-xs text-red-600 hover:bg-red-50"
            >
              Borrar
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default FractureList
