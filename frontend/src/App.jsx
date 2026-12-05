import { startTransition, useEffect, useState } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate
} from 'react-router-dom'
import { getMe, logout } from './api'
import ItemList from './pages/ItemList'
import ItemDetail from './pages/ItemDetail'
import ItemForm from './pages/ItemForm'
import Login from './pages/Login'
import Register from './pages/Register'
import MyItems from './pages/MyItems'

// 로그인해야 볼 수 있는 화면
function RequireLogin({ user, children }) {
  const location = useLocation()

  if (user === undefined) return <p>불러오는 중...</p>

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}

export default function App() {
  const navigate = useNavigate()

  // undefined: 확인 중, null: 비로그인, 문자열: 로그인한 아이디
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    getMe()
        .then(me => setUser(me.username))
        .catch(() => setUser(null))

    const handleExpired = () => setUser(null)

    window.addEventListener('auth:expired', handleExpired)

    return () => window.removeEventListener('auth:expired', handleExpired)
  }, [])

  async function handleLogout() {
    try {
      await logout()
      navigate('/')
      // 화면 이동과 함께 반영해야 로그인 화면으로 튕기지 않음
      startTransition(() => setUser(null))
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="logo">
            <span className="logo-mark">CL</span>
            Campus Lost
          </Link>
          <nav>
            <NavLink to="/" end className="nav-link">목록</NavLink>
            <Link to="/items/new" className="button">+ 신고 등록</Link>
            {user === null && (
                <NavLink to="/login" className="nav-link">로그인</NavLink>
            )}
            {user && (
                <>
                  <span className="nav-user">{user}</span>
                  <NavLink to="/my" className="nav-link">내 글</NavLink>
                  <button className="secondary" onClick={handleLogout}>
                    로그아웃
                  </button>
                </>
            )}
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<ItemList />} />
          <Route path="/items/:id" element={<ItemDetail user={user} />} />
          <Route path="/items/new" element={
            <RequireLogin user={user}><ItemForm user={user} /></RequireLogin>
          } />
          <Route path="/items/:id/edit" element={
            <RequireLogin user={user}><ItemForm user={user} /></RequireLogin>
          } />
          <Route path="/my" element={
            <RequireLogin user={user}><MyItems /></RequireLogin>
          } />
          <Route path="/login" element={<Login onLogin={setUser} />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
    </>
  )
}
