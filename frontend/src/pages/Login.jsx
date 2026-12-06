import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api'

export default function Login({ onLogin }) {
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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

        <button type="submit" disabled={submitting}>
          {submitting ? '로그인 중...' : '로그인'}
        </button>

        <Link to="/register" state={location.state}>회원가입</Link>

      </form>
  )
}
