import { useAuth } from './context/auth-context'
import { Routes, Route } from 'react-router-dom'
import GuestDemo from './pages/GuestDemo'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import Chat from './pages/Chat'
import Library from './pages/Library'
import Evaluation from './pages/Evaluation'

function App() {
  const {user}=useAuth()
  const identity=user?._id || user?.id || 'guest'
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/demo" element={<GuestDemo />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/upload" element={<Upload />} />
      <Route path="/chat" element={<Chat key={identity} />} />
      <Route path="/library" element={<Library key={identity} />} />
      <Route path="/evaluation" element={<Evaluation />} />
    </Routes>
  )
}

export default App