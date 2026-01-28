/**
 * Steganography utilities for encoding and decoding hidden messages in images
 * Uses file concatenation technique with AES-GCM encryption
 * More robust than LSB as it survives image recompression
 */

export interface EncodeOptions {
  message: string
  password?: string
}

export interface DecodeOptions {
  password?: string
}

// Delimitador único para separar la imagen del mensaje oculto
const DELIMITER = '%%SECRET_START%%'

/**
 * Genera una clave de cifrado a partir de una contraseña usando PBKDF2
 */
async function getKeyFromPassword(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  const passwordBuffer = encoder.encode(password)

  // Importar la contraseña como clave base
  const baseKey = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  )

  // Derivar una clave AES-GCM de la contraseña
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

/**
 * Cifra un mensaje usando AES-GCM (Web Crypto API nativa)
 */
async function encryptMessage(message: string, password: string): Promise<Uint8Array> {
  const encoder = new TextEncoder()
  const messageBuffer = encoder.encode(message)

  // Generar salt e IV aleatorios
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))

  // Derivar la clave de la contraseña
  const key = await getKeyFromPassword(password, salt)

  // Cifrar el mensaje
  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    messageBuffer
  )

  // Combinar: [salt(16 bytes)] + [iv(12 bytes)] + [mensaje cifrado]
  const encryptedMessage = new Uint8Array(encryptedBuffer)
  const result = new Uint8Array(salt.length + iv.length + encryptedMessage.length)
  result.set(salt, 0)
  result.set(iv, salt.length)
  result.set(encryptedMessage, salt.length + iv.length)

  return result
}

/**
 * Descifra un mensaje usando AES-GCM
 */
async function decryptMessage(encryptedData: Uint8Array, password: string): Promise<string> {
  // Extraer salt, iv y mensaje cifrado
  const salt = encryptedData.slice(0, 16)
  const iv = encryptedData.slice(16, 28)
  const encryptedMessage = encryptedData.slice(28)

  // Derivar la clave de la contraseña
  const key = await getKeyFromPassword(password, salt)

  try {
    // Descifrar el mensaje
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      encryptedMessage
    )

    const decoder = new TextDecoder()
    return decoder.decode(decryptedBuffer)
  } catch (error) {
    throw new Error('Contraseña incorrecta o datos corruptos')
  }
}

/**
 * Encode a hidden message into an image using file concatenation
 * Compatible with the EncodeOptions interface
 */
export async function encodeMessage(
  imageFile: File,
  options: EncodeOptions
): Promise<Blob> {
  const { message, password } = options

  console.log('[Steganography] Iniciando codificación...')
  console.log('[Steganography] Mensaje original:', message)
  console.log('[Steganography] Longitud del mensaje:', message.length)
  console.log('[Steganography] Con contraseña:', !!password)

  // Si hay contraseña, cifrar el mensaje
  let finalData: Uint8Array
  
  if (password) {
    console.log('[Steganography] Cifrando mensaje con AES-GCM...')
    finalData = await encryptMessage(message, password)
    console.log('[Steganography] Mensaje cifrado, tamaño:', finalData.length, 'bytes')
  } else {
    // Sin contraseña, solo codificar el mensaje como UTF-8
    console.log('[Steganography] Sin contraseña, guardando mensaje plano')
    const encoder = new TextEncoder()
    finalData = encoder.encode(message)
    console.log('[Steganography] Mensaje codificado, tamaño:', finalData.length, 'bytes')
  }

  // Leer la imagen como ArrayBuffer
  const imageBuffer = await imageFile.arrayBuffer()
  const imageArray = new Uint8Array(imageBuffer)
  console.log('[Steganography] Imagen cargada, tamaño:', imageArray.length, 'bytes')

  // Crear el delimitador
  const encoder = new TextEncoder()
  const delimiterArray = encoder.encode(DELIMITER)
  console.log('[Steganography] Delimitador:', DELIMITER, '- tamaño:', delimiterArray.length, 'bytes')

  // Concatenar: [Imagen] + [Delimitador] + [Datos (cifrados o planos)]
  const totalLength = imageArray.length + delimiterArray.length + finalData.length
  const result = new Uint8Array(totalLength)

  result.set(imageArray, 0)
  result.set(delimiterArray, imageArray.length)
  result.set(finalData, imageArray.length + delimiterArray.length)

  console.log('[Steganography] Resultado final, tamaño:', result.length, 'bytes')
  console.log('[Steganography] Estructura:')
  console.log('  - Imagen:', imageArray.length, 'bytes')
  console.log('  - Delimitador:', delimiterArray.length, 'bytes')
  console.log('  - Datos:', finalData.length, 'bytes')
  console.log('  - Total:', totalLength, 'bytes')

  // IMPORTANTE: Usar 'image/png' para evitar recompresión
  // PNG es un formato sin pérdida que preserva los datos exactos
  return new Blob([result], { type: 'image/png' })
}

/**
 * Decode a hidden message from an image
 * Compatible with the DecodeOptions interface
 */
export async function decodeMessage(
  imageUrl: string,
  options: DecodeOptions = {}
): Promise<string> {
  const { password } = options

  console.log('[Steganography] Iniciando decodificación...')
  console.log('[Steganography] URL de la imagen:', imageUrl)
  console.log('[Steganography] Con contraseña:', !!password)

  try {
    // 1. Descargar la imagen con cache busting
    const urlWithCacheBust = imageUrl.includes('?') 
      ? `${imageUrl}&t=${Date.now()}` 
      : `${imageUrl}?t=${Date.now()}`
    
    console.log('[Steganography] Descargando imagen...')
    const response = await fetch(urlWithCacheBust, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
      },
    })
    
    if (!response.ok) {
      throw new Error(`Error al descargar la imagen: ${response.status}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    const fullData = new Uint8Array(arrayBuffer)
    console.log('[Steganography] Imagen descargada, tamaño:', fullData.length, 'bytes')

    // 2. Buscar el delimitador
    const encoder = new TextEncoder()
    const delimiterArray = encoder.encode(DELIMITER)
    
    console.log('[Steganography] Buscando delimitador:', DELIMITER)
    let delimiterIndex = -1
    
    // Buscar el delimitador en los datos
    for (let i = 0; i <= fullData.length - delimiterArray.length; i++) {
      let match = true
      for (let j = 0; j < delimiterArray.length; j++) {
        if (fullData[i + j] !== delimiterArray[j]) {
          match = false
          break
        }
      }
      if (match) {
        delimiterIndex = i
        console.log('[Steganography] ✓ Delimitador encontrado en posición:', delimiterIndex)
        break
      }
    }

    if (delimiterIndex === -1) {
      console.error('[Steganography] ✗ No se encontró el delimitador')
      console.log('[Steganography] Tamaño de archivo:', fullData.length, 'bytes')
      console.log('[Steganography] Primeros 50 bytes:', Array.from(fullData.slice(0, 50)))
      console.log('[Steganography] Últimos 50 bytes:', Array.from(fullData.slice(-50)))
      throw new Error('No se encontró ningún mensaje oculto en esta imagen. Asegúrate de que la imagen fue creada con esta aplicación y tiene un mensaje oculto.')
    }

    // 3. Extraer los datos después del delimitador
    const dataStart = delimiterIndex + delimiterArray.length
    const extractedData = fullData.slice(dataStart)
    console.log('[Steganography] Datos extraídos, tamaño:', extractedData.length, 'bytes')

    if (extractedData.length === 0) {
      throw new Error('No hay datos después del delimitador')
    }

    // 4. Descifrar o decodificar según si hay contraseña
    let finalMessage: string

    if (password) {
      console.log('[Steganography] Descifrando mensaje con contraseña...')
      
      if (extractedData.length < 28) {
        // 16 bytes (salt) + 12 bytes (iv) mínimo
        throw new Error('Los datos cifrados están incompletos o corruptos')
      }

      try {
        finalMessage = await decryptMessage(extractedData, password)
        console.log('[Steganography] ✓ Mensaje descifrado exitosamente')
      } catch (error) {
        console.error('[Steganography] ✗ Error al descifrar:', error)
        throw new Error('Contraseña incorrecta o datos corruptos')
      }
    } else {
      console.log('[Steganography] Decodificando mensaje sin contraseña...')
      const decoder = new TextDecoder()
      finalMessage = decoder.decode(extractedData)
      console.log('[Steganography] ✓ Mensaje decodificado')
    }

    console.log('[Steganography] Mensaje final, longitud:', finalMessage.length)
    console.log('[Steganography] Mensaje revelado:', finalMessage.substring(0, 50) + (finalMessage.length > 50 ? '...' : ''))

    return finalMessage
  } catch (error) {
    console.error('[Steganography] Error durante la decodificación:', error)
    throw error
  }
}

/**
 * Verifica si una imagen tiene un mensaje oculto
 */
export async function hasHiddenMessage(imageUrl: string): Promise<boolean> {
  try {
    const response = await fetch(imageUrl)
    if (!response.ok) {
      return false
    }

    const arrayBuffer = await response.arrayBuffer()
    const fullData = new Uint8Array(arrayBuffer)

    const encoder = new TextEncoder()
    const delimiterArray = encoder.encode(DELIMITER)

    // Buscar el delimitador
    for (let i = 0; i <= fullData.length - delimiterArray.length; i++) {
      let match = true
      for (let j = 0; j < delimiterArray.length; j++) {
        if (fullData[i + j] !== delimiterArray[j]) {
          match = false
          break
        }
      }
      if (match) {
        console.log('[Steganography] Mensaje oculto detectado')
        return true
      }
    }

    console.log('[Steganography] No se detectó mensaje oculto')
    return false
  } catch (error) {
    console.error('[Steganography] Error verificando mensaje oculto:', error)
    return false
  }
}

/**
 * Check if an image has enough capacity for a message
 * Note: With concatenation method, capacity is virtually unlimited
 * Limited only by storage constraints
 */
export function getImageCapacity(width: number, height: number): number {
  // With concatenation, we can append any amount of data
  // Return a large number to indicate virtually unlimited capacity
  // In practice, limited by storage service constraints (e.g., Supabase 50MB limit)
  return 50 * 1024 * 1024 // 50 MB
}
