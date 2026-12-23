import { AnimatePresence, motion } from 'motion/react'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Background } from './components/Background'
import { Footer, Header } from './components/Chrome'
import { useSession, useSnapshot } from './net/store'
import { CreateRoom } from './pages/CreateRoom'
import { Home } from './pages/Home'
import { LocalGame } from './pages/LocalGame'
import { RoomPage } from './pages/RoomPage'

/** If you wander off while in a room, offer a way back. */
function BackToRoom() {
  const session = useSession()
  const snap = useSnapshot(session)
  const { pathname } = useLocation()
  const show = session && snap.status === 'open' && !pathname.startsWith('/room/')
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2">
          <Link to={`/room/${session.code}`} className="btn btn-primary shadow-2xl">
            🎬 Back to room #{session.code}
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  const top = location.pathname.split('/').slice(0, 2).join('/')
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={top}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.25 }}
        className="flex w-full flex-1 flex-col"
      >
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/local" element={<LocalGame />} />
          <Route path="/create/:mode" element={<CreateRoom />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Background />
      <div className="flex min-h-screen flex-col">
        <Header />
        <AnimatedRoutes />
        <Footer />
      </div>
      <BackToRoom />
    </HashRouter>
  )
}
