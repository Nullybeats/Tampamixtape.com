import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import {
  BarChart3,
  Menu,
  X,
  Zap,
  ChevronRight,
  User,
  LogOut,
  LayoutDashboard,
  CheckCircle2,
  Bell,
  Clock,
  XCircle,
  Search,
  Music,
  Disc3,
  Loader2,
  Command,
} from 'lucide-react'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

export function Navbar({ onAuthClick, onDashboardClick, onLogoClick }) {
  const [isOpen, setIsOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState({ artists: [], releases: [] })
  const [isSearching, setIsSearching] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const searchInputRef = useRef(null)
  const searchContainerRef = useRef(null)
  const { user, isAuthenticated, isVerified, isAdmin, isApproved, isPending, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)

  // Condense the floating nav once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Keyboard shortcut to open search (Cmd+K or Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setSearchQuery('')
        setSearchResults({ artists: [], releases: [] })
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Focus search input when opened
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [searchOpen])

  // Close search on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    if (searchOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [searchOpen])

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ artists: [], releases: [] })
      setIsSearching(false)
      return
    }

    const timeoutId = setTimeout(async () => {
      setIsSearching(true)
      try {
        // Search artists and releases in parallel
        const [artistsRes, releasesRes] = await Promise.all([
          fetch(`${API_URL}/api/artists/hot100?limit=100`),
          fetch(`${API_URL}/api/releases?limit=50`),
        ])

        const artistsData = await artistsRes.json()
        const releasesData = await releasesRes.json()

        const query = searchQuery.toLowerCase()

        // Filter artists by name
        const matchedArtists = (artistsData.artists || [])
          .filter(a => a.artistName?.toLowerCase().includes(query))
          .slice(0, 5)

        // Filter releases by name or artist
        const matchedReleases = (releasesData.releases || [])
          .filter(r =>
            r.name?.toLowerCase().includes(query) ||
            r.artistName?.toLowerCase().includes(query)
          )
          .slice(0, 5)

        setSearchResults({ artists: matchedArtists, releases: matchedReleases })
      } catch (error) {
        console.error('Search error:', error)
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Handle keyboard navigation in search results
  const totalResults = searchResults.artists.length + searchResults.releases.length
  const handleSearchKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, totalResults - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter' && totalResults > 0) {
      e.preventDefault()
      // Navigate to selected result
      if (selectedIndex < searchResults.artists.length) {
        const artist = searchResults.artists[selectedIndex]
        if (artist.profileSlug) {
          navigate(`/${artist.profileSlug}`)
        }
      } else {
        const release = searchResults.releases[selectedIndex - searchResults.artists.length]
        if (release.appleMusicUrl) {
          window.open(release.appleMusicUrl, '_blank')
        }
      }
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const handleResultClick = (type, item) => {
    if (type === 'artist' && item.profileSlug) {
      navigate(`/${item.profileSlug}`)
    } else if (type === 'release' && item.appleMusicUrl) {
      window.open(item.appleMusicUrl, '_blank')
    }
    setSearchOpen(false)
    setSearchQuery('')
    setSearchResults({ artists: [], releases: [] })
  }

  // Get status info for notification badge
  const getStatusInfo = () => {
    if (isAdmin) {
      return { icon: CheckCircle2, label: 'Admin', color: 'text-primary', bgColor: 'bg-primary/20' }
    }
    if (isApproved) {
      return { icon: CheckCircle2, label: 'Approved', color: 'text-green-400', bgColor: 'bg-green-500/20' }
    }
    if (isPending) {
      return { icon: Clock, label: 'Pending Review', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' }
    }
    return { icon: XCircle, label: 'Rejected', color: 'text-red-400', bgColor: 'bg-red-500/20' }
  }

  const statusInfo = getStatusInfo()

  const handleSignOut = () => {
    signOut()
    toast.success('Signed out', {
      description: 'You have been successfully signed out.',
    })
    navigate('/')
  }

  const navLinks = [
    { name: 'Artists', href: '/artists', isRoute: true },
    { name: 'Releases', href: '/releases', isRoute: true },
    { name: 'Best of 2026', href: '/best-of/2026', isRoute: true },
    { name: 'Tampa Hot 100', href: '#hot100' },
  ]

  // Handle anchor link navigation from any page
  const handleAnchorClick = (e, href) => {
    e.preventDefault()
    const hash = href.replace('#', '')

    if (location.pathname === '/') {
      // Already on landing page, just scroll to element
      const element = document.getElementById(hash)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    } else {
      // Navigate to landing page with hash
      navigate('/' + href)
    }
    setIsOpen(false)
  }

  // Handle scroll to anchor after navigation
  useEffect(() => {
    if (location.pathname === '/' && location.hash) {
      const hash = location.hash.replace('#', '')
      // Small delay to ensure page is rendered
      setTimeout(() => {
        const element = document.getElementById(hash)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' })
        }
      }, 100)
    }
  }, [location])

  const handleLogoClick = () => {
    if (onLogoClick) {
      onLogoClick()
    } else if (location.pathname !== '/') {
      navigate('/')
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 100 }}
      className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4"
    >
      <div
        className={cn(
          'mx-auto rounded-2xl glass transition-all duration-300 ease-out',
          scrolled
            ? 'max-w-5xl px-3 sm:px-4'
            : 'max-w-7xl px-4 sm:px-6'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between transition-all duration-300',
            scrolled ? 'h-14' : 'h-16'
          )}
        >
          {/* Logo */}
          <button
            onClick={handleLogoClick}
            className="flex items-center gap-2"
          >
            <img
              src="/favicon.png"
              alt="TampaMixtape"
              className="w-9 h-9 rounded-xl"
            />
            <span className="font-display text-xl font-bold tracking-tight">
              Tampa<span className="text-primary">Mixtape</span>
            </span>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              link.isRoute ? (
                <button
                  key={link.name}
                  onClick={() => navigate(link.href)}
                  className={`text-sm transition-colors ${
                    location.pathname === link.href
                      ? 'text-primary font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {link.name}
                </button>
              ) : (
                <button
                  key={link.name}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.name}
                </button>
              )
            ))}

            {/* Search Button */}
            <div className="relative" ref={searchContainerRef}>
              <button
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground bg-secondary/50 hover:bg-secondary rounded-lg transition-colors"
              >
                <Search className="w-4 h-4" />
                <span className="hidden lg:inline">Search</span>
                <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-background rounded border border-border">
                  <Command className="w-3 h-3" />K
                </kbd>
              </button>
            </div>
          </div>

          {/* Desktop CTA / User Menu */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/admin')}
                    className="gap-2 text-primary"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Admin
                  </Button>
                )}
                {!isAdmin && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onDashboardClick}
                    className="gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Button>
                )}

                {/* Notification Bell */}
                <div className="relative">
                  <button
                    onClick={() => setNotificationOpen(!notificationOpen)}
                    className="relative p-2 rounded-lg hover:bg-secondary transition-colors"
                  >
                    <Bell className="w-5 h-5" />
                    <span className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full ${
                      isApproved || isAdmin ? 'bg-green-500' : isPending ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                  </button>

                  <AnimatePresence>
                    {notificationOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-72 bg-card border border-border rounded-lg shadow-xl z-50"
                      >
                        <div className="p-4 border-b border-border">
                          <h3 className="text-sm font-semibold">Account Status</h3>
                        </div>
                        <div className="p-4">
                          <div className={`flex items-center gap-3 p-3 rounded-lg ${statusInfo.bgColor}`}>
                            <statusInfo.icon className={`w-5 h-5 ${statusInfo.color}`} />
                            <div>
                              <p className={`text-sm font-medium ${statusInfo.color}`}>
                                {statusInfo.label}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {isAdmin && 'Full admin access enabled'}
                                {isApproved && !isAdmin && 'Your account is active and verified'}
                                {isPending && 'Your application is being reviewed'}
                                {!isApproved && !isPending && !isAdmin && 'Please contact support'}
                              </p>
                            </div>
                          </div>
                          {isPending && (
                            <p className="text-xs text-muted-foreground mt-3">
                              We typically review applications within 24-48 hours.
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{user?.artistName}</span>
                  {isVerified && (
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-red-400 hover:text-red-300"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onAuthClick('signin')}
                >
                  Sign In
                </Button>
                <Button
                  size="sm"
                  className="gap-1"
                  onClick={() => onAuthClick('signup')}
                >
                  <Zap className="w-4 h-4" />
                  Get Started
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>

          {/* Mobile Search + Menu Buttons */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-lg hover:bg-secondary transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg hover:bg-secondary transition-colors"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="md:hidden mx-auto mt-2 max-w-7xl rounded-2xl glass overflow-hidden"
        >
          <div className="px-4 py-4 space-y-3">
            {navLinks.map((link) => (
              link.isRoute ? (
                <button
                  key={link.name}
                  onClick={() => { navigate(link.href); setIsOpen(false); }}
                  className={`block py-2 w-full text-left transition-colors ${
                    location.pathname === link.href
                      ? 'text-primary font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {link.name}
                </button>
              ) : (
                <button
                  key={link.name}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className="block py-2 w-full text-left text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.name}
                </button>
              )
            ))}
            <div className="pt-3 space-y-2">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <div className="text-sm font-medium flex items-center gap-1">
                        {user?.artistName}
                        {isVerified && (
                          <CheckCircle2 className="w-3 h-3 text-green-400" />
                        )}
                        {isAdmin && (
                          <span className="text-xs text-primary">(Admin)</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{user?.email}</div>
                    </div>
                  </div>
                  {isAdmin ? (
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      onClick={() => { navigate('/admin'); setIsOpen(false); }}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Admin Dashboard
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      onClick={() => { onDashboardClick(); setIsOpen(false); }}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Dashboard
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    className="w-full gap-2 text-red-400"
                    onClick={() => { handleSignOut(); setIsOpen(false); }}
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => { onAuthClick('signin'); setIsOpen(false); }}
                  >
                    Sign In
                  </Button>
                  <Button
                    className="w-full gap-1"
                    onClick={() => { onAuthClick('signup'); setIsOpen(false); }}
                  >
                    <Zap className="w-4 h-4" />
                    Get Started
                  </Button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Search Modal - Rendered at root level for both mobile and desktop */}
      <AnimatePresence>
        {searchOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              ref={searchContainerRef}
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="fixed top-20 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:right-auto md:w-[500px] bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="p-3 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search artists, releases..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setSelectedIndex(0)
                    }}
                    onKeyDown={handleSearchKeyDown}
                    className="pl-10 pr-4 bg-secondary border-0 focus-visible:ring-1 focus-visible:ring-primary"
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                  )}
                </div>
              </div>

              <div className="max-h-[60vh] overflow-y-auto">
                {/* Artists Results */}
                {searchResults.artists.length > 0 && (
                  <div className="p-2">
                    <p className="px-2 py-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">Artists</p>
                    {searchResults.artists.map((artist, idx) => (
                      <button
                        key={artist.id}
                        onClick={() => handleResultClick('artist', artist)}
                        className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-colors ${
                          selectedIndex === idx ? 'bg-secondary' : 'hover:bg-secondary/50'
                        }`}
                      >
                        {artist.avatar ? (
                          <img src={artist.avatar} alt={artist.artistName} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                            <User className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <div className="flex-1 text-left">
                          <p className="text-sm font-medium">{artist.artistName}</p>
                          <p className="text-xs text-muted-foreground">{artist.genres || 'Artist'}</p>
                        </div>
                        <Music className="w-4 h-4 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Releases Results */}
                {searchResults.releases.length > 0 && (
                  <div className="p-2 border-t border-border">
                    <p className="px-2 py-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">Releases</p>
                    {searchResults.releases.map((release, idx) => (
                      <button
                        key={release.id}
                        onClick={() => handleResultClick('release', release)}
                        className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-colors ${
                          selectedIndex === searchResults.artists.length + idx ? 'bg-secondary' : 'hover:bg-secondary/50'
                        }`}
                      >
                        {release.image ? (
                          <img src={release.image} alt={release.name} className="w-8 h-8 rounded object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center">
                            <Disc3 className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <div className="flex-1 text-left">
                          <p className="text-sm font-medium">{release.name}</p>
                          <p className="text-xs text-muted-foreground">{release.artistName}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">{release.type}</Badge>
                      </button>
                    ))}
                  </div>
                )}

                {/* Empty State */}
                {searchQuery && !isSearching && totalResults === 0 && (
                  <div className="p-8 text-center">
                    <Search className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
                    <p className="text-sm text-muted-foreground">No results found for "{searchQuery}"</p>
                  </div>
                )}

                {/* Initial State */}
                {!searchQuery && (
                  <div className="p-8 text-center">
                    <p className="text-sm text-muted-foreground">Start typing to search artists and releases</p>
                  </div>
                )}
              </div>

              <div className="p-2 border-t border-border bg-secondary/30">
                <div className="flex items-center justify-between px-2 text-[10px] text-muted-foreground">
                  <span>↑↓ Navigate</span>
                  <span>↵ Select</span>
                  <span>Esc Close</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
