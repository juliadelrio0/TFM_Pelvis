// Tipos de datos de las anotaciones y de su configuración.
// Es un primer borrador: el modelo de datos completo se definirá más adelante.

// ---------------------------------------------------------------------------
// Valores de los campos
// ---------------------------------------------------------------------------

// Valor de un campo anotado. Hay tres situaciones y no se mezclan:
//  - Sin rellenar: el campo NO aparece (no hay FieldValue).
//  - Con respuesta: { status: 'answered', value: '...' }. La respuesta puede ser
//    un hallazgo negativo (p. ej. «Sin fractura»): eso lo indica la configuración.
//  - No evaluable: { status: 'notEvaluable' }. Se miró, pero no se puede valorar.
// Como cada variante tiene su propio `status`, TypeScript no deja crear un
// valor que sea a la vez «con respuesta» y «no evaluable».
export type FieldValue =
  | { status: 'answered'; value: string }
  | { status: 'notEvaluable' }

// Valores de varios campos, indexados por el id del campo de la configuración.
// Ejemplo: { laterality: { status: 'answered', value: 'right' } }
export type FieldValues = Record<string, FieldValue>

// ---------------------------------------------------------------------------
// Configuración (src/config/annotationConfig.json)
// ---------------------------------------------------------------------------

// Una opción de un desplegable.
//  - value: código estable que se guarda (no cambia aunque cambie el texto).
//  - label: texto que ve la médica.
//  - negative: true si la opción significa que el hallazgo no está presente.
export type FieldOption = {
  value: string
  label: string
  negative?: boolean
}

// Definición de un campo configurable (un desplegable).
//  - pending: si existe, el campo aún no tiene escala definida y se muestra
//    desactivado con este aviso.
//  - regionColor: solo en campos con región dibujable (Singh, artrosis):
//    color de su cuadro en la imagen, en formato «#rrggbb».
//  - regionLabel: nombre corto para la etiqueta de la región («Singh»).
export type FieldDefinition = {
  id: string
  label: string
  allowNotEvaluable: boolean
  options: FieldOption[]
  pending?: string
  regionColor?: string
  regionLabel?: string
}

// Archivo de configuración completo: campos por fractura, por imagen y por cadera.
// fractureColor: color de los cuadros de fractura, en formato «#rrggbb».
export type AnnotationConfig = {
  version: number
  fractureColor: string
  fractureFields: FieldDefinition[]
  imageFields: FieldDefinition[]
  hipFields: FieldDefinition[]
}

// ---------------------------------------------------------------------------
// Anotaciones
// ---------------------------------------------------------------------------

// Rectángulo en coordenadas de la imagen original (píxeles de la radiografía):
// (x, y) es la esquina superior izquierda; width y height, el ancho y el alto.
export type Region = {
  x: number
  y: number
  width: number
  height: number
}

// Lado del paciente (no de la pantalla).
export type HipSide = 'right' | 'left'

// Campos de cada cadera (Singh, Tönnis...), por separado para cada lado.
// Ejemplo: { right: { singh: {...} }, left: {} }
export type HipValues = Record<HipSide, FieldValues>

// Regiones dibujadas en cada cadera, por lado y por id de campo.
// Como solo hay un hueco por campo y lado, no puede haber dos regiones de
// Singh en la misma cadera. Un campo que no aparece no tiene región.
// Ejemplo: { right: { singh: {x, y, width, height} }, left: {} }
export type HipRegions = Record<HipSide, Record<string, Region>>

// Identifica la región de un campo (Singh, artrosis...) en una cadera concreta.
export type HipRegionRef = { kind: 'hipRegion'; side: HipSide; fieldId: string }

// Qué se va a dibujar al arrastrar sobre la imagen:
//  - una fractura nueva, o
//  - la región de un campo en una cadera.
// null (fuera de este tipo) significa «no se está dibujando»: modo Mover.
export type DrawTarget = { kind: 'fracture' } | HipRegionRef

// Qué está seleccionado: una fractura concreta (por su id) o una región de cadera.
// null (fuera de este tipo) significa «nada seleccionado».
export type Selection = { kind: 'fracture'; id: string } | HipRegionRef

// Convierte una selección en un texto único («fracture:abc», «right:singh»).
// Sirve para comparar selecciones y como `key` de React.
export function selectionKey(selection: Selection): string {
  return selection.kind === 'fracture'
    ? `fracture:${selection.id}`
    : `${selection.side}:${selection.fieldId}`
}

// ---------------------------------------------------------------------------
// Archivo exportado (JSON que se descarga con «Exportar anotaciones»)
// ---------------------------------------------------------------------------

// Valor de un campo en el archivo exportado. A diferencia de la app, aquí
// «sin rellenar» se escribe explícitamente como { status: 'missing' }, para
// que quien lea el archivo no lo confunda con «el campo no existía».
export type ExportedFieldValue =
  | { status: 'missing' }
  | { status: 'answered'; value: string }
  | { status: 'notEvaluable' }

// Campo de una cadera: su valor y su región (null si no se dibujó).
export type ExportedHipField = ExportedFieldValue & { region: Region | null }

// Estructura completa del archivo exportado de una imagen.
//  - schemaVersion: versión de esta estructura (cambia si cambiamos el formato).
//  - configVersion: versión de annotationConfig.json con la que se anotó.
//  - exportedAt: fecha y hora de la exportación (ISO 8601, en UTC).
//  - image: nombre del archivo, huella SHA-256 y tamaño en píxeles.
//  - Coordenadas en píxeles enteros de la imagen original.
export type AnnotationExport = {
  schemaVersion: number
  configVersion: number
  exportedAt: string
  image: {
    fileName: string
    sha256: string
    width: number
    height: number
  }
  imageFields: Record<string, ExportedFieldValue>
  fractures: {
    number: number
    box: Region
    fields: Record<string, ExportedFieldValue>
  }[]
  hips: Record<HipSide, Record<string, ExportedHipField>>
}

// Cuadro delimitador de una fractura.
// Las coordenadas están en píxeles de la imagen original (no de la pantalla):
// (x, y) es la esquina superior izquierda; width y height, el ancho y el alto.
// Así el cuadro no depende del zoom y es lo que necesitarán los modelos.
// attributes: valores de los campos de config.fractureFields (lateralidad, grado...).
export type FractureBox = {
  id: string
  x: number
  y: number
  width: number
  height: number
  attributes: FieldValues
}
