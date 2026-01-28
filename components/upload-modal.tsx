'use client'

import React from "react"

import { useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { encodeMessage, getImageCapacity } from '@/lib/steganography'
import Image from 'next/image'

interface UploadModalProps {
  currentUser: { id: string; username: string }
  onClose: () => void
  onPostCreated: () => void
}

export function UploadModal({ currentUser, onClose, onPostCreated }: UploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [secretMessage, setSecretMessage] = useState('')
  const [secretPassword, setSecretPassword] = useState('')
  const [hasSecret, setHasSecret] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [imageCapacity, setImageCapacity] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    setSelectedFile(file)
    setError('')

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new window.Image()
      img.onload = () => {
        const capacity = getImageCapacity(img.width, img.height)
        setImageCapacity(capacity)
      }
      img.src = e.target?.result as string
      setPreviewUrl(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  async function handleUpload() {
    if (!selectedFile) return

    setUploading(true)
    setError('')

    try {
      let fileToUpload = selectedFile
      console.log('[v0] Starting upload, has secret:', hasSecret, 'message:', secretMessage)

      // Encode secret message if provided
      if (hasSecret && secretMessage) {
        if (secretMessage.length > imageCapacity) {
          throw new Error(
            `Message too long. Maximum ${imageCapacity} characters for this image.`
          )
        }

        console.log('[v0] Encoding message into image...')
        const encodedBlob = await encodeMessage(selectedFile, {
          message: secretMessage,
          password: secretPassword || undefined,
        })
        console.log('[v0] Message encoded successfully, blob size:', encodedBlob.size)
        
        // Ensure we're uploading as PNG to preserve steganography
        const fileName = selectedFile.name.replace(/\.[^/.]+$/, '.png')
        fileToUpload = new File([encodedBlob], fileName, {
          type: 'image/png',
        })
      }

      // Upload to Supabase Storage
      const fileName = `${currentUser.id}/${Date.now()}-${fileToUpload.name}`
      console.log('[v0] Uploading to Supabase storage:', fileName)
      
      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(fileName, fileToUpload)

      if (uploadError) throw uploadError

      // Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from('images').getPublicUrl(fileName)

      console.log('[v0] Upload successful, public URL:', publicUrl)

      // Create post record
      const { error: insertError } = await supabase.from('posts').insert({
        user_id: currentUser.id,
        image_url: publicUrl,
        title: title || null,
        description: description || null,
        has_secret: hasSecret && !!secretMessage,
      })

      if (insertError) throw insertError

      console.log('[v0] Post created successfully')
      onPostCreated()
      onClose()
    } catch (err) {
      console.error('[v0] Upload error:', err)
      setError(err instanceof Error ? err.message : 'Failed to upload')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-background rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative">
        <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b border-border px-8 py-6 flex items-center justify-between rounded-t-3xl z-10">
          <h2 className="text-2xl font-bold">Upload Laboratory</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <div className="p-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Left: Image Upload */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Image</h3>
              
              {!previewUrl ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-80 border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-foreground/50 hover:bg-muted/50 transition-all cursor-pointer"
                >
                  <svg
                    className="w-16 h-16 text-muted-foreground"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <div className="text-center">
                    <p className="font-medium text-foreground">Click to upload image</p>
                    <p className="text-sm text-muted-foreground mt-1">PNG, JPG up to 10MB</p>
                  </div>
                </button>
              ) : (
                <div className="relative">
                  <Image
                    src={previewUrl || "/placeholder.svg"}
                    alt="Preview"
                    width={400}
                    height={400}
                    className="w-full h-auto rounded-2xl"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null)
                      setPreviewUrl(null)
                      setImageCapacity(0)
                    }}
                    className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black transition-colors"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                  {imageCapacity > 0 && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      Capacity: {imageCapacity} characters
                    </div>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* Right: Details & Secret */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Details</h3>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium mb-2">
                      Title (optional)
                    </label>
                    <input
                      id="title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full h-12 px-4 bg-muted border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-foreground/20 transition-all"
                      placeholder="Give your post a title"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium mb-2">
                      Description (optional)
                    </label>
                    <textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full h-24 px-4 py-3 bg-muted border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-foreground/20 transition-all resize-none"
                      placeholder="Describe your post"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Secret Message</h3>
                  <button
                    type="button"
                    onClick={() => setHasSecret(!hasSecret)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      hasSecret ? 'bg-foreground' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${
                        hasSecret ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {hasSecret && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="secret" className="block text-sm font-medium mb-2">
                        Hidden message
                      </label>
                      <textarea
                        id="secret"
                        value={secretMessage}
                        onChange={(e) => setSecretMessage(e.target.value)}
                        className="w-full h-24 px-4 py-3 bg-muted border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-foreground/20 transition-all resize-none"
                        placeholder="Enter your secret message..."
                        maxLength={imageCapacity}
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        {secretMessage.length} / {imageCapacity} characters
                      </div>
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-sm font-medium mb-2">
                        Password (optional)
                      </label>
                      <input
                        id="password"
                        type="password"
                        value={secretPassword}
                        onChange={(e) => setSecretPassword(e.target.value)}
                        className="w-full h-12 px-4 bg-muted border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-foreground/20 transition-all"
                        placeholder="Protect with a password"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-4 mt-8">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 border border-border rounded-xl font-semibold hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="flex-1 h-12 bg-foreground text-background rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : 'Publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
