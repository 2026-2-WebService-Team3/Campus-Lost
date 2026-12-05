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

  if (user === undefined) return <p className="panel empty" role="status">불러오는 중...</p>

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}

// 하단 탭바 아이콘 (글자가 함께 있어 장식용)
const ICONS = {
  list: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  write: 'M12 5v14M5 12h14',
  my: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0'
}

function Icon({ name }) {
  return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[name]} />
      </svg>
  )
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
            <svg className="logo-mark" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a8 8 0 0 0-8 8c0 5.5 8 12 8 12s8-6.5 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
            </svg>
            Campus Lost
          </Link>
          {/* 화면 이동 메뉴: 넓은 화면은 로고 옆, 좁은 화면은 하단 탭바 */}
          <nav className="menu" aria-label="주 메뉴">
            <NavLink to="/" end className="nav-link"><Icon name="list" />목록</NavLink>
            {user && <NavLink to="/my" className="nav-link"><Icon name="my" />내 글</NavLink>}
            <Link to="/items/new" className="button write"><Icon name="write" />신고 등록</Link>
          </nav>

          {/* 계정 영역: 항상 오른쪽 위 */}
          <div className="account">
            {user === null && (
                <NavLink to="/login" className="button secondary login">로그인</NavLink>
            )}
            {user && (
                <>
                  <span className="nav-user"><strong>{user}</strong>님</span>
                  <button className="secondary logout" onClick={handleLogout}>
                    로그아웃
                  </button>
                </>
            )}
          </div>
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
