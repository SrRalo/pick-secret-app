'use client'

import React from "react"

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase, type Post, type Comment } from '@/lib/supabase'
import { decodeMessage } from '@/lib/steganography'

interface PostModalProps {
  post: Post
  currentUser: { id: string; username: string } | null
  onClose: () => void
  onPostUpdated: () => void
}

export function PostModal({ post, currentUser, onClose, onPostUpdated }: PostModalProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLiked, setIsLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(post.likes_count)
  const [showSecretDecoder, setShowSecretDecoder] = useState(false)
  const [secretPassword, setSecretPassword] = useState('')
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null)
  const [decoding, setDecoding] = useState(false)
  const [decodeError, setDecodeError] = useState('')

  useEffect(() => {
    loadComments()
    checkIfLiked()
  }, [post.id])

  async function loadComments() {
    const { data } = await supabase
      .from('comments')
      .select(
        `
        *,
        profiles (id, username, avatar_url)
      `
      )
      .eq('post_id', post.id)
      .order('created_at', { ascending: false })

    if (data) setComments(data)
  }

  async function checkIfLiked() {
    if (!currentUser) return

    const { data } = await supabase
      .from('likes')
      .select('id')
      .eq('post_id', post.id)
      .eq('user_id', currentUser.id)
      .single()

    setIsLiked(!!data)
  }

  async function toggleLike() {
    if (!currentUser) return

    if (isLiked) {
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', currentUser.id)
      setIsLiked(false)
      setLikesCount((prev) => prev - 1)
    } else {
      await supabase.from('likes').insert({
        post_id: post.id,
        user_id: currentUser.id,
      })
      setIsLiked(true)
      setLikesCount((prev) => prev + 1)
    }

    onPostUpdated()
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault()
    if (!currentUser || !newComment.trim()) return

    const { error } = await supabase.from('comments').insert({
      post_id: post.id,
      user_id: currentUser.id,
      content: newComment.trim(),
    })

    if (!error) {
      setNewComment('')
      loadComments()
      onPostUpdated()
    }
  }

  async function handleDecodeSecret() {
    setDecoding(true)
    setDecodeError('')
    setDecodedMessage(null)

    try {
      const message = await decodeMessage(post.image_url, {
        password: secretPassword || undefined,
      })
      setDecodedMessage(message)
    } catch (err) {
      console.error('[v0] Decode error:', err)
      setDecodeError(
        err instanceof Error ? err.message : 'Failed to decode. Wrong password?'
      )
    } finally {
      setDecoding(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-background rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row">
        {/* Left: Image */}
        <div className="md:w-1/2 bg-black flex items-center justify-center relative">
          <Image
            src={post.image_url || "/placeholder.svg"}
            alt={post.title || 'Post image'}
            width={800}
            height={800}
            className="w-full h-auto max-h-[90vh] object-contain"
          />
          {post.has_secret && (
            <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-medium">
              Contains Secret
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div className="md:w-1/2 flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-red-500 flex items-center justify-center text-white font-semibold">
                {post.profiles.username[0].toUpperCase()}
              </div>
              <div>
                <p className="font-semibold">{post.profiles.username}</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(post.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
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

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Title & Description */}
            {post.title && <h2 className="text-xl font-bold">{post.title}</h2>}
            {post.description && (
              <p className="text-muted-foreground leading-relaxed">{post.description}</p>
            )}

            {/* Secret Decoder */}
            {post.has_secret && (
              <div className="bg-muted rounded-2xl p-4">
                <button
                  onClick={() => setShowSecretDecoder(!showSecretDecoder)}
                  className="flex items-center justify-between w-full"
                >
                  <h3 className="font-semibold">Decode Secret Message</h3>
                  <svg
                    className={`w-5 h-5 transition-transform ${
                      showSecretDecoder ? 'rotate-180' : ''
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {showSecretDecoder && (
                  <div className="mt-4 space-y-3">
                    <input
                      type="password"
                      value={secretPassword}
                      onChange={(e) => setSecretPassword(e.target.value)}
                      placeholder="Password (if protected)"
                      className="w-full h-10 px-3 bg-background border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-foreground/20"
                    />
                    <button
                      onClick={handleDecodeSecret}
                      disabled={decoding}
                      className="w-full h-10 bg-foreground text-background rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {decoding ? 'Decoding...' : 'Reveal Secret'}
                    </button>

                    {decodedMessage && (
                      <div className="bg-background p-3 rounded-lg">
                        <p className="text-sm font-medium mb-1">Secret Message:</p>
                        <p className="text-foreground leading-relaxed break-words">
                          {decodedMessage}
                        </p>
                      </div>
                    )}

                    {decodeError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
                        {decodeError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Comments */}
            <div>
              <h3 className="font-semibold mb-4">
                Comments ({comments.length})
              </h3>
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {comment.profiles.username[0].toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm">
                        <span className="font-semibold">{comment.profiles.username}</span>{' '}
                        <span className="text-muted-foreground">{comment.content}</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-border p-6 space-y-4">
            {/* Actions */}
            <div className="flex items-center gap-4">
              <button
                onClick={toggleLike}
                disabled={!currentUser}
                className="flex items-center gap-2 group"
              >
                <svg
                  className={`w-6 h-6 transition-all ${
                    isLiked
                      ? 'fill-red-500 text-red-500'
                      : 'fill-none text-foreground group-hover:text-red-500'
                  }`}
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                <span className="font-medium">{likesCount}</span>
              </button>
              <button className="flex items-center gap-2">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                <span className="font-medium">{comments.length}</span>
              </button>
            </div>

            {/* Add Comment */}
            {currentUser && (
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 h-10 px-4 bg-muted border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-foreground/20"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim()}
                  className="px-6 h-10 bg-foreground text-background rounded-full font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  Post
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
