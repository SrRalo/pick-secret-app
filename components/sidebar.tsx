'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

interface SidebarProps {
  currentUser: { username: string; avatar_url: string | null } | null
  onUploadClick: () => void
  onAuthClick: () => void
  onLogout: () => void
}

export function Sidebar({ currentUser, onUploadClick, onAuthClick, onLogout }: SidebarProps) {
  const [activeIcon, setActiveIcon] = useState('home')
  const router = useRouter()

  const iconButton = (
    icon: string,
    label: string,
    onClick?: () => void,
    isActive?: boolean
  ) => (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
        isActive
          ? 'bg-foreground text-background'
          : 'bg-background hover:bg-muted text-foreground'
      } shadow-sm relative`}
      aria-label={label}
    >
      {icon === 'home' && (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
        </svg>
      )}
      {icon === 'user' && (
        currentUser?.avatar_url ? (
          <Image
            src={currentUser.avatar_url || "/placeholder.svg"}
            alt="User avatar"
            width={48}
            height={48}
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
              clipRule="evenodd"
            />
          </svg>
        )
      )}
      {icon === 'help' && (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"
            clipRule="evenodd"
          />
        </svg>
      )}
      {icon === 'plus' && (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
            clipRule="evenodd"
          />
        </svg>
      )}
      {icon === 'logout' && (
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </button>
  )

  return (
    <aside className="fixed left-8 top-8 z-50 flex flex-col gap-4">
      {/* Logo */}
      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-500 to-red-500 flex items-center justify-center shadow-lg mb-2">
        <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0c-6.627 0-12 5.372-12 12 0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146 1.124.347 2.317.535 3.554.535 6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z" />
        </svg>
      </div>

      {/* Navigation Icons */}
      <div className="flex flex-col gap-3">
        {iconButton('home', 'Home', () => {
          setActiveIcon('home')
          router.push('/')
        }, activeIcon === 'home')}
        {iconButton('user', 'Profile', currentUser ? () => setActiveIcon('user') : onAuthClick, activeIcon === 'user')}
        {iconButton('plus', 'Upload', onUploadClick)}
        {iconButton('help', 'Help', () => {
          setActiveIcon('help')
          router.push('/help')
        }, activeIcon === 'help')}
      </div>

      {/* Divider - solo aparece si hay usuario logueado */}
      {currentUser && <div className="w-12 h-px bg-border my-2" />}

      {/* Logout - solo aparece si hay usuario logueado */}
      {currentUser && (
        <div className="flex flex-col gap-3">
          {iconButton('logout', 'Logout', onLogout)}
        </div>
      )}
    </aside>
  )
}
