import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api'

export default function Register() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()

    if (submitting) return

    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await register(username, password)

      navigate('/login', { replace: true, state: { registered: true } })

    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
      <form className="panel item-form auth-form" onSubmit={handleSubmit}>

        <h1>회원가입</h1>

        <label className="field">
          <span>아이디 <small>(3~30자)</small></span>
          <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              minLength={3}
              maxLength={30}
              required
          />
        </label>

        <label className="field">
          <span>비밀번호 <small>(6~72자)</small></span>
          <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              maxLength={72}
              required
          />
        </label>

        <label className="field">
          <span>비밀번호 확인</span>
          <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? '가입 중...' : '가입하기'}
        </button>

        <Link to="/login">로그인으로 돌아가기</Link>

      </form>
  )
}
