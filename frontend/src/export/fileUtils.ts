// Utilidades del navegador para la exportación: huella de un archivo y descarga.

// Calcula la huella SHA-256 de un archivo y la devuelve como texto hexadecimal
// (64 caracteres). Usa la Web Crypto API, que ya trae el navegador.
// Es asíncrona: leer el archivo y calcular la huella lleva un momento.
export async function sha256Hex(file: File): Promise<string> {
  const bytes = await file.arrayBuffer()
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  // Cada byte (0-255) se escribe con dos dígitos hexadecimales (00-ff).
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// Descarga `data` como archivo JSON con el nombre indicado.
// Se crea un enlace invisible que apunta al contenido y se «pulsa» por código.
export function downloadJson(data: unknown, fileName: string): void {
  // JSON.stringify con 2 espacios: el archivo queda legible para una persona.
  const text = JSON.stringify(data, null, 2)
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()

  // Liberamos la memoria del contenido. Esperamos un momento para que el
  // navegador haya empezado la descarga antes de invalidar la URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Nombre del archivo exportado a partir del de la imagen:
// «pelvis_0001.png» → «pelvis_0001_anotaciones.json».
export function exportFileName(imageFileName: string): string {
  const dot = imageFileName.lastIndexOf('.')
  const baseName = dot > 0 ? imageFileName.slice(0, dot) : imageFileName
  return `${baseName}_anotaciones.json`
}
