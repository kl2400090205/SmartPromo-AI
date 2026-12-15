import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { getApiError } from '../api/client'
import { useAuth } from '../context/useAuth'
import { roles, homeForRole } from '../utils/roles'

export default function Login() {
  const { user, loading: authLoading, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', role: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (authLoading) return <div className="auth-loading" role="status">Checking your session…</div>
  if (user) return <Navigate to={homeForRole(user.role)} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.role) {
      setError('Select your role to continue.')
      return
    }
    setSubmitting(true)
    try {
      const profile = await login({ email: form.email.trim(), password: form.password, role: form.role })
      navigate(homeForRole(profile.role), { replace: true })
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-brand">
          <div className="auth-brand-mark"><Sparkles size={20} /></div>
          <div><strong>SmartPromo AI</strong><span>Intelligent Retail Decisions</span></div>
        </div>
        <div className="auth-welcome">
          <span className="auth-eyebrow">SECURE WORKSPACE</span>
          <h1 id="login-title">Welcome Back</h1>
          <p>Sign in to continue to your SmartPromo workspace.</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="login-email">Email address</label>
          <div className="auth-input-wrap">
            <Mail size={17} aria-hidden="true" />
            <input id="login-email" type="email" autoComplete="username" required maxLength={254}
              placeholder="you@company.com" value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </div>
          <label htmlFor="login-password">Password</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} aria-hidden="true" />
            <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              required maxLength={128} placeholder="Enter your password" value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <label htmlFor="login-role">Sign in as</label>
          <select id="login-role" required value={form.role}
            onChange={(event) => setForm({ ...form, role: event.target.value })}>
            <option value="" disabled>Select your role</option>
            {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
          </select>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-security-note"><LockKeyhole size={13} /> Your account is protected with secure authentication.</p>
      </section>
      <aside className="auth-aside">
        <div className="auth-aside-content">
          <span>SMARTER RETAIL. BETTER OUTCOMES.</span>
          <h2>Make every promotion work harder.</h2>
          <p>Bring inventory, customer insight, and profitable campaigns together in one intelligent workspace.</p>
          <div className="auth-aside-metric"><strong>One view</strong><span>for every retail decision</span></div>
        </div>
      </aside>
    </main>
  )
}
