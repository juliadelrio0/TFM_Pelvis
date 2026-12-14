// Construye el contenido del archivo exportado a partir de lo anotado.
// Es una función «pura»: no usa React ni el navegador, solo recibe datos y
// devuelve datos. Así es fácil de entender y de probar.
import type {
  AnnotationConfig,
  AnnotationExport,
  ExportedFieldValue,
  ExportedHipField,
  FieldDefinition,
  FieldValue,
  FieldValues,
  FractureBox,
  HipRegions,
  HipSide,
  HipValues,
  Region,
} from '../types'

// Versión de la estructura del archivo. Subirla si se cambia su formato.
export const EXPORT_SCHEMA_VERSION = 1

// Todo lo necesario para construir el archivo.
export type AnnotationExportInput = {
  image: { fileName: string; sha256: string; width: number; height: number }
  imageValues: FieldValues
  boxes: FractureBox[]
  hipValues: HipValues
  hipRegions: HipRegions
  // Fecha de exportación. Se pasa desde fuera (en vez de calcularla aquí)
  // para que la función devuelva siempre lo mismo con los mismos datos.
  exportedAt: string
}

export function buildAnnotationExport(
  input: AnnotationExportInput,
  config: AnnotationConfig,
): AnnotationExport {
  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    configVersion: config.version,
    exportedAt: input.exportedAt,
    image: input.image,

    imageFields: exportFields(config.imageFields, input.imageValues),

    // El número es la posición en la lista, igual que en la pantalla.
    fractures: input.boxes.map((box, index) => ({
      number: index + 1,
      box: roundRegion(box),
      fields: exportFields(config.fractureFields, box.attributes),
    })),

    hips: {
      right: exportHip(config.hipFields, input.hipValues, input.hipRegions, 'right'),
      left: exportHip(config.hipFields, input.hipValues, input.hipRegions, 'left'),
    },
  }
}

// Escribe TODOS los campos de la configuración, también los vacíos ('missing').
function exportFields(
  fields: FieldDefinition[],
  values: FieldValues,
): Record<string, ExportedFieldValue> {
  const result: Record<string, ExportedFieldValue> = {}
  for (const field of fields) {
    result[field.id] = exportValue(values[field.id])
  }
  return result
}

// Campos de una cadera: valor + región (null si no hay región).
function exportHip(
  fields: FieldDefinition[],
  hipValues: HipValues,
  hipRegions: HipRegions,
  side: HipSide,
): Record<string, ExportedHipField> {
  const result: Record<string, ExportedHipField> = {}
  for (const field of fields) {
    const region = hipRegions[side][field.id]
    result[field.id] = {
      ...exportValue(hipValues[side][field.id]),
      region: region ? roundRegion(region) : null,
    }
  }
  return result
}

// Valor de la app → valor exportado. undefined (sin rellenar) → 'missing'.
function exportValue(value: FieldValue | undefined): ExportedFieldValue {
  if (value === undefined) return { status: 'missing' }
  return value // 'answered' y 'notEvaluable' se escriben igual que en la app.
}

// Redondea a píxeles enteros. Solo copia x, y, width y height
// (así no se cuelan otras propiedades, como el id interno de una fractura).
function roundRegion(region: Region): Region {
  return {
    x: Math.round(region.x),
    y: Math.round(region.y),
    width: Math.round(region.width),
    height: Math.round(region.height),
  }
}
