
import { useState, useEffect, useRef } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import logo from '../assets/favicon1.png'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: '2D Artworks', to: '/2d-artworks' },
  { label: '3D Assets', to: '/3d-assets' },
  { label: 'Tutorials', to: '/tutorials' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export default function Navbar() {
  const { user, loading, isLoggedIn, logout } = useAuth()
  const { cartCount } = useCart()

  const navigate = useNavigate()
  const location = useLocation()

  // CHANGE 1: Controls the mobile hamburger menu.
  const [menuOpen, setMenuOpen] = useState(false)

  // CHANGE 2: References used to animate the desktop active-tab background.
  const desktopNavRef = useRef(null)

  const [indicator, setIndicator] = useState({
    left: 0,
    width: 0,
    top: 0,
    height: 0,
    visible: false,
  })

  // CHANGE 3: Measure the active desktop tab and move the black background.
  useEffect(() => {
    const updateIndicator = () => {
      const container = desktopNavRef.current

      if (!container) return

      const activeTab = container.querySelector(
        'a[aria-current="page"]'
      )

      if (!activeTab) {
        setIndicator((previous) => ({
          ...previous,
          visible: false,
        }))
        return
      }

      const containerRect = container.getBoundingClientRect()
      const activeRect = activeTab.getBoundingClientRect()

      // The desktop navigation is hidden below the large breakpoint.
      if (!containerRect.width || !activeRect.width) {
        setIndicator((previous) => ({
          ...previous,
          visible: false,
        }))
        return
      }

      setIndicator({
        left: activeRect.left - containerRect.left,
        width: activeRect.width,
        top: activeRect.top - containerRect.top,
        height: activeRect.height,
        visible: true,
      })
    }

    // Wait for layout to settle before measuring.
    const frame = requestAnimationFrame(updateIndicator)

    // Recalculate when the browser window changes size.
    window.addEventListener('resize', updateIndicator)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateIndicator)
    }
  }, [location.pathname, isLoggedIn, cartCount])

  // CHANGE 4: Close the mobile menu after logout.
  const handleLogout = async () => {
    try {
      await logout()
      setMenuOpen(false)
      navigate('/')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  // CHANGE 5: Shared links for desktop and mobile navigation.
  const renderLinks = (mobile = false) => (
    <>
      {NAV_LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.to === '/'}
          onClick={() => setMenuOpen(false)}
          className={({ isActive }) =>
            mobile
              ? 'block px-4 py-3 rounded-md text-sm font-medium transition-colors ' +
                (isActive
                  ? 'bg-ink text-paper'
                  : 'text-ink hover:bg-mist-100')
              : 'relative z-10 px-4 py-2 rounded-md text-sm font-medium transition-colors ' +
                (isActive
                  ? 'text-paper'
                  : 'text-ink hover:bg-mist-100')
          }
        >
          {link.label}
        </NavLink>
      ))}

      {/* Cart appears only when the customer is logged in. */}
      {isLoggedIn && (
        <NavLink
          to="/cart"
          onClick={() => setMenuOpen(false)}
          className={({ isActive }) =>
            mobile
              ? 'block px-4 py-3 rounded-md text-sm font-medium transition-colors ' +
                (isActive
                  ? 'bg-ink text-paper'
                  : 'text-ink hover:bg-mist-100')
              : 'relative z-10 px-4 py-2 rounded-md text-sm font-medium transition-colors ' +
                (isActive
                  ? 'text-paper'
                  : 'text-ink hover:bg-mist-100')
          }
        >
          Cart{cartCount > 0 ? ` (${cartCount})` : ''}
        </NavLink>
      )}
    </>
  )

  return (
    <header className="sticky top-0 z-50 bg-paper border-b border-mist-100">

      {/* CHANGE 6: One coordinated responsive header row.
          Mobile: logo + hamburger.
          Desktop: logo + navigation + account controls.
          Using lg ensures all desktop elements switch together. */}
      <div
        className="
          max-w-page
          mx-auto
          w-full
          px-4
          lg:px-8
          flex
          items-center
          justify-between
          gap-3
          h-20
          lg:h-[120px]
          py-2
          lg:py-0
        "
      >

        {/* LOGO — smaller on mobile, original size on desktop. */}
        <NavLink
          to="/"
          aria-label="EL — Eliud Okwomi home"
          onClick={() => setMenuOpen(false)}
          className="flex flex-col leading-none shrink-0"
        >
          <img
            src={logo}
            alt="EL Logo"
            className="
              w-16
              h-16
              lg:w-35
              lg:h-35
              object-contain
              transition-all
              duration-300
            "
          />
        </NavLink>

        {/* CHANGE 7: Desktop navigation.
            The active black background is now a single moving element. */}
        <nav
          aria-label="Main navigation"
          className="
            hidden
            lg:flex
            items-center
            gap-1
            flex-1
            min-w-0
            justify-center
            translate-y-11
          "
        >
          <div
            ref={desktopNavRef}
            className="relative flex items-center gap-1"
          >

            {/* Animated black active-tab background. */}
            <span
              aria-hidden="true"
              className="
                absolute
                z-0
                rounded-md
                bg-ink
                pointer-events-none
              "
              style={{
                left: indicator.left,
                top: indicator.top,
                width: indicator.width,
                height: indicator.height,
                opacity: indicator.visible ? 1 : 0,
                transition:
                  'left 300ms ease, width 300ms ease, top 300ms ease, height 300ms ease, opacity 150ms ease',
              }}
            />

            {renderLinks(false)}

          </div>
        </nav>

        {/* DESKTOP ACCOUNT AREA — hidden on mobile and tablet. */}
        <div className="hidden lg:flex items-center justify-end min-w-[150px] shrink-0">

          {loading ? (
            <span className="text-sm text-ink/40">...</span>
          ) : isLoggedIn ? (
            <div className="flex items-center gap-4">

              <Link
                to="/account"
                className="text-sm font-medium text-ink transition hover:opacity-60"
              >
                {user?.displayName || 'Account'}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="text-sm font-medium text-ink transition hover:opacity-60"
              >
                Log out
              </button>

            </div>
          ) : (
            <div className="flex items-center gap-4">

              <Link
                to="/login"
                className="text-sm font-medium text-ink transition hover:opacity-60"
              >
                Log in
              </Link>

              <Link
                to="/signup"
                className="text-sm font-medium text-ink transition hover:opacity-60"
              >
                Sign up
              </Link>

            </div>
          )}

        </div>

        {/* CHANGE 8: Hamburger appears below the lg breakpoint.
            It stays on the same row as the mobile logo. */}
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="
            lg:hidden
            ml-auto
            shrink-0
            flex
            flex-col
            gap-1.5
            p-3
            text-ink
          "
        >
          <span
            className={`block w-6 h-0.5 bg-ink transition-transform duration-300 ${
              menuOpen ? 'translate-y-2 rotate-45' : ''
            }`}
          />

          <span
            className={`block w-6 h-0.5 bg-ink transition-opacity duration-300 ${
              menuOpen ? 'opacity-0' : ''
            }`}
          />

          <span
            className={`block w-6 h-0.5 bg-ink transition-transform duration-300 ${
              menuOpen ? '-translate-y-2 -rotate-45' : ''
            }`}
          />
        </button>

      </div>

      {/* CHANGE 9: Mobile menu expands below the header.
          It is completely separate from the desktop navigation. */}
      <div
        id="mobile-navigation"
        aria-hidden={!menuOpen}
        className={`
          lg:hidden
          overflow-hidden
          transition-all
          duration-300
          ease-in-out
          ${
            menuOpen
              ? 'max-h-[700px] opacity-100 visible'
              : 'max-h-0 opacity-0 invisible pointer-events-none'
          }
        `}
      >
        <nav
          aria-label="Mobile navigation"
          className="
            px-4
            pb-5
            flex
            flex-col
            gap-1
            border-t
            border-mist-100
          "
        >

          {renderLinks(true)}

          {/* Mobile account controls. */}
          <div className="border-t border-mist-100 mt-3 pt-3 flex flex-col gap-2">

            {loading ? (
              <span className="px-4 py-2 text-sm text-ink/40">
                Loading...
              </span>
            ) : isLoggedIn ? (
              <>
                <Link
                  to="/account"
                  onClick={() => setMenuOpen(false)}
                  className="px-4 py-3 text-sm font-medium text-ink"
                >
                  {user?.displayName || 'Account'}
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-3 text-left text-sm font-medium text-ink"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="px-4 py-3 text-sm font-medium text-ink"
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="px-4 py-3 text-sm font-medium text-ink"
                >
                  Sign up
                </Link>
              </>
            )}

          </div>

        </nav>
      </div>

    </header>
  )
}
