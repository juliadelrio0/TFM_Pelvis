// Tipos de datos de las anotaciones.
// Es un primer borrador: el modelo de datos completo se definirá más adelante.

// Cuadro delimitador de una fractura.
// Las coordenadas están en píxeles de la imagen original (no de la pantalla):
// (x, y) es la esquina superior izquierda; width y height, el ancho y el alto.
// Así el cuadro no depende del zoom y es lo que necesitarán los modelos.
export type FractureBox = {
  id: string
  x: number
  y: number
  width: number
  height: number
}
