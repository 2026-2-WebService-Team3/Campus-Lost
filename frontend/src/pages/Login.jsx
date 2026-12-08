import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { GOOGLE_LOGIN_URL, getAuthProviders, login } from '../api'

export default function Login({ onLogin }) {
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleEnabled, setGoogleEnabled] = useState(false)
  const [searchParams] = useSearchParams()

  // Backend에 Google 로그인이 설정된 경우에만 버튼 표시
  useEffect(() => {
    getAuthProviders()
        .then(providers => setGoogleEnabled(Boolean(providers.google)))
        .catch(() => setGoogleEnabled(false))
  }, [])

  // Google 로그인 실패 시 Backend가 /login?error=google 로 보냄
  const googleError = searchParams.get('error') === 'google'

  async function handleSubmit(e) {
    e.preventDefault()

    if (submitting) return

    setSubmitting(true)
    setError('')

    try {
      const me = await login(username, password)

      onLogin(me.username)
      navigate(location.state?.from || '/', { replace: true })

    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
      <form className="panel item-form auth-form" onSubmit={handleSubmit}>

        <h1>로그인</h1>

        {location.state?.registered && (
            <p className="success" role="status">가입이 완료됐습니다. 로그인해 주세요.</p>
        )}

        <label className="field">
          <span>아이디</span>
          <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
          />
        </label>

        <label className="field">
          <span>비밀번호</span>
          <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        {googleError && !error && (
            <p className="error" role="alert">Google 로그인에 실패했습니다. 다시 시도해 주세요.</p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? '로그인 중...' : '로그인'}
        </button>

        {googleEnabled && (
            // 페이지 이동이 필요하므로 fetch가 아닌 일반 링크
            <a className="button secondary google-login" href={GOOGLE_LOGIN_URL}>
              Google로 로그인
            </a>
        )}

        <Link to="/register" state={location.state}>회원가입</Link>

      </form>
  )
}
