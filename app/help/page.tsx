'use client'

import { Sidebar } from '@/components/sidebar'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function HelpPage() {
  const [currentUser, setCurrentUser] = useState<{
    id: string
    username: string
    avatar_url: string | null
  } | null>(null)

  useEffect(() => {
    checkUser()
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        checkUser()
      } else {
        setCurrentUser(null)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  async function checkUser() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      if (profile) {
        setCurrentUser(profile)
      }
    }
  }

  async function handleLogout() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      setCurrentUser(null)
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        currentUser={currentUser}
        onUploadClick={() => {}}
        onAuthClick={() => {}}
        onLogout={handleLogout}
      />

      <main className="ml-32 mr-8 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4">¿Cómo funciona nuestra app?</h1>
            <p className="text-lg text-muted-foreground">
              Descubre cómo ocultamos mensajes secretos dentro de tus imágenes de forma segura
            </p>
          </div>

          {/* Diagrama del proceso */}
          <div className="bg-card rounded-2xl p-8 shadow-lg mb-8">
            <h2 className="text-2xl font-bold mb-6 text-center">Proceso de Esteganografía con Cifrado</h2>
            
            <div className="space-y-8">
              {/* Paso 1: Cifrado */}
              <div className="relative">
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold text-lg">
                    1
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">Cifrado del Mensaje</h3>
                    <p className="text-muted-foreground mb-4">
                      Usamos <span className="font-mono bg-muted px-2 py-1 rounded">Web Crypto API</span> (nativa del navegador) 
                      para cifrar tu mensaje secreto con <span className="font-mono bg-muted px-2 py-1 rounded">AES-GCM</span>.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border-l-4 border-pink-500">
                      <p className="text-sm font-mono">
                        "Mi mensaje secreto" → <span className="text-pink-500">🔒 Cifrado AES-GCM</span> → "a8f3c2d9e1b7..."
                      </p>
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      ✓ Estándar moderno y seguro<br/>
                      ✓ No requiere librerías externas pesadas<br/>
                      ✓ Protección criptográfica de nivel militar
                    </div>
                  </div>
                </div>
                <div className="absolute left-6 top-16 bottom-0 w-0.5 bg-gradient-to-b from-pink-500 to-transparent"></div>
              </div>

              {/* Paso 2: Delimitador */}
              <div className="relative">
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center font-bold text-lg">
                    2
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">Marcador de Posición</h3>
                    <p className="text-muted-foreground mb-4">
                      Agregamos un delimitador único para identificar dónde termina la imagen y dónde comienza el secreto.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border-l-4 border-red-500">
                      <p className="text-sm font-mono">
                        Delimitador: <span className="text-red-500">%%SECRET_START%%</span>
                      </p>
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      ✓ Permite identificar el inicio del mensaje oculto<br/>
                      ✓ Secuencia única que no aparece en imágenes normales<br/>
                      ✓ Facilita la extracción del mensaje posteriormente
                    </div>
                  </div>
                </div>
                <div className="absolute left-6 top-16 bottom-0 w-0.5 bg-gradient-to-b from-red-500 to-transparent"></div>
              </div>

              {/* Paso 3: Concatenación */}
              <div className="relative">
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500 text-white flex items-center justify-center font-bold text-lg">
                    3
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">Concatenación de Datos</h3>
                    <p className="text-muted-foreground mb-4">
                      Combinamos la imagen original con el mensaje cifrado en un solo archivo.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border-l-4 border-purple-500">
                      <div className="space-y-2 font-mono text-sm">
                        <div>1. Imagen → <span className="text-blue-500">ArrayBuffer</span></div>
                        <div>2. Mensaje cifrado → <span className="text-green-500">Uint8Array</span></div>
                        <div className="text-purple-500 font-bold">
                          3. Resultado: [Binario Imagen] + [%%SECRET_START%%] + [Mensaje Cifrado]
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      ✓ La imagen sigue siendo válida y visible<br/>
                      ✓ El mensaje está oculto al final del archivo<br/>
                      ✓ Invisible para usuarios normales
                    </div>
                  </div>
                </div>
                <div className="absolute left-6 top-16 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 to-transparent"></div>
              </div>

              {/* Paso 4: Subida */}
              <div>
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-lg">
                    4
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">Subida a Supabase Storage</h3>
                    <p className="text-muted-foreground mb-4">
                      El nuevo archivo (imagen + secreto) se sube como un <span className="font-mono bg-muted px-2 py-1 rounded">Blob</span> a Supabase.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border-l-4 border-blue-500">
                      <p className="text-sm font-mono">
                        Blob final → <span className="text-blue-500">☁️ Supabase Storage</span> → URL pública
                      </p>
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      ✓ Almacenamiento seguro en la nube<br/>
                      ✓ Accesible mediante URL<br/>
                      ✓ El secreto permanece oculto para quienes no tienen la clave
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Diagrama visual simplificado */}
          <div className="bg-card rounded-2xl p-8 shadow-lg mb-8">
            <h2 className="text-2xl font-bold mb-6 text-center">Diagrama Visual del Proceso</h2>
            
            <div className="flex flex-col items-center gap-4">
              {/* Mensaje original */}
              <div className="w-full max-w-2xl bg-pink-500/10 border-2 border-pink-500 rounded-lg p-4">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Entrada</div>
                  <div className="font-mono">📝 "Mi mensaje secreto"</div>
                </div>
              </div>

              <div className="text-2xl">↓</div>

              {/* Cifrado */}
              <div className="w-full max-w-2xl bg-red-500/10 border-2 border-red-500 rounded-lg p-4">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Cifrado AES-GCM</div>
                  <div className="font-mono">🔒 a8f3c2d9e1b7f4a3...</div>
                </div>
              </div>

              <div className="text-2xl">↓</div>

              {/* Imagen + Secreto */}
              <div className="w-full max-w-2xl bg-purple-500/10 border-2 border-purple-500 rounded-lg p-4">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Concatenación</div>
                  <div className="font-mono text-sm">
                    🖼️ [Imagen original] + 
                    <span className="text-purple-500"> %%SECRET_START%% </span> + 
                    🔒 [Mensaje cifrado]
                  </div>
                </div>
              </div>

              <div className="text-2xl">↓</div>

              {/* Resultado final */}
              <div className="w-full max-w-2xl bg-blue-500/10 border-2 border-blue-500 rounded-lg p-4">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Resultado</div>
                  <div className="font-mono">☁️ Imagen en Supabase con secreto oculto</div>
                </div>
              </div>
            </div>
          </div>

          {/* Sección de seguridad */}
          <div className="bg-gradient-to-br from-pink-500/10 to-red-500/10 rounded-2xl p-8 border border-pink-500/20">
            <h2 className="text-2xl font-bold mb-4">🔐 Seguridad y Privacidad</h2>
            <div className="space-y-3 text-muted-foreground">
              <p>✓ <strong>Cifrado de nivel militar:</strong> AES-GCM es el mismo estándar usado por bancos y gobiernos</p>
              <p>✓ <strong>Sin librerías de terceros:</strong> Usamos Web Crypto API nativa del navegador</p>
              <p>✓ <strong>Invisible a simple vista:</strong> La imagen se ve completamente normal</p>
              <p>✓ <strong>Solo tú tienes la clave:</strong> Sin la contraseña correcta, el mensaje es inaccesible</p>
              <p>✓ <strong>No se puede detectar fácilmente:</strong> El mensaje está al final del archivo binario</p>
            </div>
          </div>

          {/* Botón de regreso */}
          <div className="mt-8 text-center">
            <a
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-foreground text-background rounded-full font-semibold hover:opacity-90 transition-opacity"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              Volver al inicio
            </a>
          </div>
        </div>
      </main>
    </div>
  )
}
