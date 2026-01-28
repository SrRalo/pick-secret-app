'use client'

import { useEffect, useState } from 'react'
import { supabase, type Post } from '@/lib/supabase'
import { MasonryGrid } from '@/components/masonry-grid'
import { Sidebar } from '@/components/sidebar'
import { PostModal } from '@/components/post-modal'
import { UploadModal } from '@/components/upload-modal'
import { AuthModal } from '@/components/auth-modal'

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [currentUser, setCurrentUser] = useState<{
    id: string
    username: string
    avatar_url: string | null
  } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadPosts()
    checkUser()
    
    // Suscribirse a cambios de autenticación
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

  async function loadPosts() {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(
          `
          *,
          profiles (id, username, avatar_url)
        `
        )
        .order('created_at', { ascending: false })

      if (error) throw error
      setPosts(data || [])
    } catch (error) {
      console.error('[v0] Error loading posts:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // Limpiar el estado del usuario
      setCurrentUser(null)
      
      // Opcional: Cerrar modales abiertos
      setShowUploadModal(false)
      setSelectedPost(null)
      
      console.log('Sesión cerrada exitosamente')
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    }
  }

  const filteredPosts = posts.filter((post) => {
    if (!searchQuery) return true
    return (
      post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <Sidebar
        currentUser={currentUser}
        onUploadClick={() => {
          if (currentUser) {
            setShowUploadModal(true)
          } else {
            setShowAuthModal(true)
          }
        }}
        onAuthClick={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <main className="ml-32 mr-8 py-8">
        {/* Search Bar */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="relative">
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-14 pl-6 pr-14 bg-muted border-0 rounded-full text-base focus:outline-none focus:ring-2 focus:ring-foreground/20 transition-all"
            />
            <button
              className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center"
              aria-label="Search"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Posts Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-foreground/20 border-t-foreground rounded-full animate-spin" />
          </div>
        ) : (
          <div className="max-w-7xl mx-auto">
            <MasonryGrid posts={filteredPosts} onPostClick={setSelectedPost} />
          </div>
        )}
      </main>

      {/* Modals */}
      {selectedPost && (
        <PostModal
          post={selectedPost}
          currentUser={currentUser}
          onClose={() => setSelectedPost(null)}
          onPostUpdated={loadPosts}
        />
      )}

      {showUploadModal && currentUser && (
        <UploadModal
          currentUser={currentUser}
          onClose={() => setShowUploadModal(false)}
          onPostCreated={loadPosts}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={() => {
            setShowAuthModal(false)
            checkUser()
          }}
        />
      )}
    </div>
  )
}