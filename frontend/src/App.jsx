import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useNavigate, useParams, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { AudioPlayerProvider } from '@/components/audio/AudioPlayer'
import { Navbar } from '@/components/landing/Navbar'
import { Hero } from '@/components/landing/Hero'
import { DiscoverySection } from '@/components/landing/DiscoverySection'
import { TrendingSection } from '@/components/landing/TrendingSection'
import { Hot100Section } from '@/components/landing/Hot100Section'
import { Footer } from '@/components/landing/Footer'
import { useLandingData } from '@/hooks/useLandingData'
import { AuthModal } from '@/components/auth/AuthModal'
import { Dashboard } from '@/components/dashboard/Dashboard'
import { ArtistPage } from '@/components/artist/ArtistPage'
import { PendingApproval } from '@/components/user/PendingApproval'
import { UserProfilePage } from '@/components/user/UserProfilePage'
import { FanProfilePage } from '@/components/user/FanProfilePage'
import { UserSettings } from '@/components/user/UserSettings'
import { EventsPage } from '@/components/events/EventsPage'
import { ArtistsPage } from '@/components/artists/ArtistsPage'
import { ReleasesPage } from '@/components/releases/ReleasesPage'
import { BestOfArchivePage, BestOfYearPage } from '@/components/best-of'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import { AboutPage } from '@/components/pages/AboutPage'
import { ContactPage } from '@/components/pages/ContactPage'
import { PrivacyPage } from '@/components/pages/PrivacyPage'
import { TermsPage } from '@/components/pages/TermsPage'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

// Module-scoped Lenis instance so route changes can reset scroll through it
let lenisInstance = null

// Smooth scroll (Apple-style). Disabled under prefers-reduced-motion.
function SmoothScroll() {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })
    lenisInstance = lenis

    let rafId
    const raf = (time) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisInstance = null
    }
  }, [])

  return null
}

// Scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname])

  return null
}

function LandingPage({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()
  const { data: landingData } = useLandingData()

  const handleDashboardClick = () => {
    if (isAuthenticated) {
      if (isApproved) {
        navigate('/profile')
      } else {
        navigate('/pending')
      }
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
      />
      <main>
        <Hero stats={landingData?.stats} artists={landingData?.artists} releases={landingData?.releases} />
        <DiscoverySection releases={landingData?.releases?.slice(0, 4)} />
        <TrendingSection artists={landingData?.artists?.slice(0, 5)} releases={landingData?.releases} />
        <Hot100Section artists={landingData?.artists?.slice(0, 10)} />
      </main>
      <Footer adSettings={landingData?.ad} />
    </div>
  )
}

function ArtistPageWrapper({ onAuthClick }) {
  const { artistId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleBack = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated) {
      if (isApproved) {
        navigate('/profile')
      } else {
        navigate('/pending')
      }
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleBack}
      />
      <ArtistPage
        artistId={artistId}
        onBack={handleBack}
        onAuthClick={onAuthClick}
      />
    </div>
  )
}

function DashboardPage({ onAuthClick }) {
  const navigate = useNavigate()

  const handleClose = () => {
    navigate('/')
  }

  const handleLogoClick = () => {
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleClose}
        onLogoClick={handleLogoClick}
      />
      <Dashboard onClose={handleClose} />
    </div>
  )
}

function PendingApprovalPage({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved, isLoading } = useAuth()

  // Wait for auth to load
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Redirect if not authenticated or already approved
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }
  if (isApproved) {
    return <Navigate to="/profile" replace />
  }

  const handleLogoClick = () => {
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onLogoClick={handleLogoClick}
      />
      <PendingApproval />
    </div>
  )
}

function UserProfilePageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isPending, isLoading, user, isFan } = useAuth()

  // Wait for auth to load
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }

  // Redirect to pending if not approved (only artists can be pending)
  if (isPending) {
    return <Navigate to="/pending" replace />
  }

  // Fans live at /fan/<username> so their link can never collide with an artist's
  if (isFan) {
    return <Navigate to={user?.username ? `/fan/${user.username}` : '/'} replace />
  }

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    navigate('/profile')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <UserProfilePage isOwnProfile={true} profileSlug={user?.profileSlug} />
    </div>
  )
}

function FanProfilePageWrapper({ onAuthClick }) {
  const { username } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={() => navigate('/')}
      />
      <FanProfilePage username={username} />
    </div>
  )
}

function PublicProfilePageWrapper({ onAuthClick }) {
  const { profileSlug } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, isApproved, user } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  // Check if this is the user's own profile
  const isOwnProfile = isAuthenticated && user?.profileSlug === profileSlug

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <UserProfilePage isOwnProfile={isOwnProfile} profileSlug={profileSlug} />
    </div>
  )
}

function UserSettingsPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isPending, isLoading } = useAuth()

  // Wait for auth to load
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }

  // Redirect to pending if not approved
  if (isPending) {
    return <Navigate to="/pending" replace />
  }

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    navigate('/profile')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <UserSettings />
    </div>
  )
}

function EventsPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <EventsPage />
    </div>
  )
}

function ArtistsPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <ArtistsPage />
    </div>
  )
}

function ReleasesPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <ReleasesPage />
    </div>
  )
}

function BestOfArchivePageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={() => { if (isAuthenticated && isApproved) navigate('/profile') }}
        onLogoClick={() => navigate('/')}
      />
      <BestOfArchivePage />
    </div>
  )
}

function BestOfYearPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={() => { if (isAuthenticated && isApproved) navigate('/profile') }}
        onLogoClick={() => navigate('/')}
      />
      <BestOfYearPage />
    </div>
  )
}

function AdminDashboardWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin, isLoading } = useAuth()

  // Wait for auth to load
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Redirect if not authenticated or not admin
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/" replace />
  }

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    navigate('/admin')
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <AdminDashboard />
    </div>
  )
}

function AboutPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <AboutPage />
    </div>
  )
}

function ContactPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <ContactPage />
    </div>
  )
}

function PrivacyPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <PrivacyPage />
    </div>
  )
}

function TermsPageWrapper({ onAuthClick }) {
  const navigate = useNavigate()
  const { isAuthenticated, isApproved } = useAuth()

  const handleLogoClick = () => {
    navigate('/')
  }

  const handleDashboardClick = () => {
    if (isAuthenticated && isApproved) {
      navigate('/profile')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar
        onAuthClick={onAuthClick}
        onDashboardClick={handleDashboardClick}
        onLogoClick={handleLogoClick}
      />
      <TermsPage />
    </div>
  )
}

function AppRoutes() {
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalTab, setAuthModalTab] = useState('signup')

  const handleAuthClick = (tab) => {
    setAuthModalTab(tab)
    setAuthModalOpen(true)
  }

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={<LandingPage onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/artist/:artistId"
          element={<ArtistPageWrapper onAuthClick={handleAuthClick} />}
        />

        {/* User Routes */}
        <Route
          path="/pending"
          element={<PendingApprovalPage onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/profile"
          element={<UserProfilePageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/settings"
          element={<UserSettingsPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/events"
          element={<EventsPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/artists"
          element={<ArtistsPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/releases"
          element={<ReleasesPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/best-of"
          element={<BestOfArchivePageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/best-of/:year"
          element={<BestOfYearPageWrapper onAuthClick={handleAuthClick} />}
        />

        <Route
          path="/fan/:username"
          element={<FanProfilePageWrapper onAuthClick={handleAuthClick} />}
        />

        {/* Static Pages */}
        <Route
          path="/about"
          element={<AboutPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/contact"
          element={<ContactPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/privacy"
          element={<PrivacyPageWrapper onAuthClick={handleAuthClick} />}
        />
        <Route
          path="/terms"
          element={<TermsPageWrapper onAuthClick={handleAuthClick} />}
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={<AdminDashboardWrapper onAuthClick={handleAuthClick} />}
        />

        {/* Legacy Dashboard Route (redirect to profile) */}
        <Route
          path="/dashboard"
          element={<DashboardPage onAuthClick={handleAuthClick} />}
        />

        {/* Legacy callback route - redirects to home */}
        <Route path="/callback" element={<Navigate to="/" replace />} />

        {/* Public Profile Route - MUST be last to avoid catching other routes */}
        <Route
          path="/:profileSlug"
          element={<PublicProfilePageWrapper onAuthClick={handleAuthClick} />}
        />
      </Routes>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <SmoothScroll />
      <AuthProvider>
        <AudioPlayerProvider>
          <ScrollToTop />
          <AppRoutes />
          <Toaster
            position="top-right"
            richColors
            closeButton
            theme="dark"
          />
        </AudioPlayerProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
