// Carga el archivo de configuración y le asigna su tipo.
// Los componentes importan la configuración desde aquí, no desde el JSON:
// si un día viene del backend, solo habrá que cambiar este archivo.
import type { AnnotationConfig } from '../types'
import rawConfig from './annotationConfig.json'

// Al asignarlo a una variable con tipo, TypeScript comprueba que el JSON
// tiene la forma de AnnotationConfig (y avisa al compilar si no es así).
export const annotationConfig: AnnotationConfig = rawConfig
