/**
 * Steganography utilities for encoding and decoding hidden messages in images
 * Uses LSB (Least Significant Bit) technique to hide data in image pixels
 */

export interface EncodeOptions {
  message: string
  password?: string
}

export interface DecodeOptions {
  password?: string
}

/**
 * Simple XOR cipher for basic encryption
 */
function xorEncrypt(text: string, key: string): string {
  if (!key) return text
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length))
  }
  return result
}

/**
 * Convert string to binary
 */
function stringToBinary(str: string): string {
  return str
    .split('')
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('')
}

/**
 * Convert binary to string
 */
function binaryToString(binary: string): string {
  const bytes = binary.match(/.{8}/g) || []
  return bytes.map((byte) => String.fromCharCode(parseInt(byte, 2))).join('')
}

/**
 * Encode a hidden message into an image
 */
export async function encodeMessage(
  imageFile: File,
  options: EncodeOptions
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const { message, password } = options

    // Encrypt message if password provided
    const finalMessage = password ? xorEncrypt(message, password) : message

    // Add delimiter to mark end of message
    const messageWithDelimiter = finalMessage + '###END###'
    const binaryMessage = stringToBinary(messageWithDelimiter)

    const img = new Image()
    img.crossOrigin = 'anonymous'
    const reader = new FileReader()

    reader.onload = (e) => {
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Could not get canvas context'))
            return
          }

          canvas.width = img.width
          canvas.height = img.height
          ctx.drawImage(img, 0, 0)

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const data = imageData.data

          // Check if image has enough capacity
          const availableBits = (data.length / 4) * 3 // RGB channels only
          if (binaryMessage.length > availableBits) {
            reject(new Error('Message too long for this image'))
            return
          }

          // Encode message into LSB of RGB channels
          let messageIndex = 0
          for (let i = 0; i < data.length && messageIndex < binaryMessage.length; i++) {
            // Skip alpha channel (every 4th byte)
            if ((i + 1) % 4 === 0) continue

            // Replace LSB with message bit
            data[i] = (data[i] & 0xfe) | parseInt(binaryMessage[messageIndex])
            messageIndex++
          }

          ctx.putImageData(imageData, 0, 0)

          // Convert canvas to blob
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('Failed to create image blob'))
            }
          }, 'image/png')
        } catch (error) {
          reject(error)
        }
      }

      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = e.target?.result as string
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(imageFile)
  })
}

/**
 * Decode a hidden message from an image
 */
export async function decodeMessage(
  imageUrl: string,
  options: DecodeOptions = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    const { password } = options

    console.log('[v0] Starting decode for image:', imageUrl)

    const img = new Image()
    
    // Set crossOrigin before setting src
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      console.log('[v0] Image loaded successfully, dimensions:', img.width, 'x', img.height)
      
      try {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Could not get canvas context'))
          return
        }

        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)

        console.log('[v0] Image drawn to canvas')

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data

        console.log('[v0] Extracted image data, total pixels:', data.length / 4)

        // Extract bits from LSB of RGB channels
        let binaryMessage = ''
        for (let i = 0; i < data.length; i++) {
          // Skip alpha channel
          if ((i + 1) % 4 === 0) continue

          // Get LSB
          binaryMessage += (data[i] & 1).toString()
        }

        console.log('[v0] Extracted binary message length:', binaryMessage.length)

        // Convert binary to string
        let message = binaryToString(binaryMessage)

        console.log('[v0] Converted to string, searching for delimiter...')

        // Find delimiter
        const delimiterIndex = message.indexOf('###END###')
        if (delimiterIndex === -1) {
          console.log('[v0] No delimiter found in message')
          reject(new Error('No hidden message found'))
          return
        }

        console.log('[v0] Delimiter found at index:', delimiterIndex)

        message = message.substring(0, delimiterIndex)

        // Decrypt if password provided
        const finalMessage = password ? xorEncrypt(message, password) : message

        console.log('[v0] Successfully decoded message, length:', finalMessage.length)

        resolve(finalMessage)
      } catch (error) {
        console.error('[v0] Error during decode:', error)
        reject(error)
      }
    }

    img.onerror = (e) => {
      console.error('[v0] Image load error:', e)
      reject(new Error('Failed to load image. Image may not have CORS enabled or may not exist.'))
    }
    
    // Append timestamp to bust cache and ensure we get the latest version
    const urlWithCacheBust = imageUrl.includes('?') 
      ? `${imageUrl}&t=${Date.now()}` 
      : `${imageUrl}?t=${Date.now()}`
    
    console.log('[v0] Loading image from:', urlWithCacheBust)
    img.src = urlWithCacheBust
  })
}

/**
 * Check if an image has enough capacity for a message
 */
export function getImageCapacity(width: number, height: number): number {
  // 3 bits per pixel (RGB channels)
  const totalBits = width * height * 3
  // 8 bits per character + delimiter
  const delimiterLength = '###END###'.length
  return Math.floor(totalBits / 8) - delimiterLength
}
