'use client'

import { useEffect, useState, useRef } from 'react'
import Image from 'next/image'
import type { Post } from '@/lib/supabase'

interface MasonryGridProps {
  posts: Post[]
  onPostClick: (post: Post) => void
}

export function MasonryGrid({ posts, onPostClick }: MasonryGridProps) {
  const [columns, setColumns] = useState(4)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const updateColumns = () => {
      const width = window.innerWidth
      if (width < 640) setColumns(2)
      else if (width < 1024) setColumns(3)
      else if (width < 1536) setColumns(4)
      else setColumns(5)
    }

    updateColumns()
    window.addEventListener('resize', updateColumns)
    return () => window.removeEventListener('resize', updateColumns)
  }, [])

  // Distribute posts into columns
  const columnPosts: Post[][] = Array.from({ length: columns }, () => [])
  posts.forEach((post, index) => {
    columnPosts[index % columns].push(post)
  })

  return (
    <div ref={containerRef} className="flex gap-4">
      {columnPosts.map((columnItems, columnIndex) => (
        <div key={columnIndex} className="flex flex-col gap-4 flex-1">
          {columnItems.map((post) => (
            <PostCard key={post.id} post={post} onClick={() => onPostClick(post)} />
          ))}
        </div>
      ))}
    </div>
  )
}

interface PostCardProps {
  post: Post
  onClick: () => void
}

function PostCard({ post, onClick }: PostCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false)

  return (
    <div
      onClick={onClick}
      className="group relative bg-background rounded-3xl overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300"
    >
      <div className="relative w-full">
        <Image
          src={post.image_url || "/placeholder.svg"}
          alt={post.title || 'Post image'}
          width={400}
          height={400}
          className="w-full h-auto"
          onLoad={() => setImageLoaded(true)}
          style={{ opacity: imageLoaded ? 1 : 0, transition: 'opacity 0.3s' }}
        />
        
        {/* Secret indicator */}
        {post.has_secret && (
          <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-medium">
            Secret
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div className="flex items-center gap-2 text-white">
            <div className="flex items-center gap-1">
              <svg
                className="w-4 h-4"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-sm font-medium">{post.likes_count}</span>
            </div>
            <div className="flex items-center gap-1">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              <span className="text-sm font-medium">{post.comments_count}</span>
            </div>
          </div>
          {post.title && (
            <h3 className="text-white font-semibold mt-2 line-clamp-2">{post.title}</h3>
          )}
        </div>
      </div>
    </div>
  )
}
