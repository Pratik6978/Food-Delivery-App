import { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

type LoginMethod = 'OTP' | 'PASSWORD'

export default function Login() {
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('OTP')
  const [forgotPassword, setForgotPassword] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [code, setCode] = useState('')
  const [challengeId, setChallengeId] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login, requestOtp, verifyOtp, requestPasswordReset, resetPassword } = useAuth()
  const navigate = useNavigate()

  function clearChallenge() {
    setChallengeId('')
    setDemoCode('')
    setCode('')
    setInfo('')
    setError('')
  }

  function selectLoginMethod(method: LoginMethod) {
    setForgotPassword(false)
    setLoginMethod(method)
    clearChallenge()
    setPassword('')
    setNewPassword('')
    setConfirmNewPassword('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    try {
      let authenticatedUser
      if (forgotPassword && !challengeId) {
        const channel = identifier.includes('@') ? 'EMAIL' : 'MOBILE'
        const challenge = await requestPasswordReset(identifier.trim(), channel)
        setChallengeId(challenge.challengeId)
        setDemoCode(challenge.demoCode ?? '')
        setInfo(challenge.message)
        return
      } else if (forgotPassword) {
        if (newPassword !== confirmNewPassword) {
          setError('The passwords do not match.')
          return
        }
        await resetPassword(challengeId, code.trim(), newPassword)
        clearChallenge()
        setForgotPassword(false)
        setLoginMethod('PASSWORD')
        setPassword('')
        setNewPassword('')
        setConfirmNewPassword('')
        setInfo('Your password has been reset. Sign in with your new password.')
        return
      } else if (loginMethod === 'PASSWORD') {
        authenticatedUser = await login(identifier.trim(), password)
      } else if (!challengeId) {
        const channel = identifier.includes('@') ? 'EMAIL' : 'MOBILE'
        const challenge = await requestOtp(identifier.trim(), channel)
        setChallengeId(challenge.challengeId)
        setDemoCode(challenge.demoCode ?? '')
        setInfo(challenge.message)
        return
      } else {
        authenticatedUser = await verifyOtp(challengeId, code.trim())
      }

      navigate(authenticatedUser.role === 'CUSTOMER' ? '/' : '/dashboard')
    } catch (cause) {
      if (forgotPassword && challengeId && axios.isAxiosError(cause) && cause.response?.status === 401) {
        setError('That code is invalid or expired. Please try again.')
      } else if (forgotPassword && challengeId && axios.isAxiosError(cause) && cause.response?.status === 400) {
        setError('Choose a password with at least 8 characters.')
      } else if (forgotPassword && challengeId) {
        setError('Could not reset your password. Please try again.')
      } else if (loginMethod === 'PASSWORD' && !forgotPassword) {
        setError('Invalid email/mobile number or password.')
      } else if (challengeId) {
        setError('That code is invalid or expired. Please try again.')
      } else if (axios.isAxiosError(cause) && cause.response?.status === 503) {
        setError('Email or SMS OTP delivery is not configured. Please use password login or configure the provider.')
      } else if (axios.isAxiosError(cause) && cause.response?.status === 429) {
        setError('Please wait 30 seconds before requesting another code.')
      } else if (axios.isAxiosError(cause) && cause.response?.status === 400) {
        setError('Enter a valid email or a mobile number with its country code, such as +14155552671.')
      } else if (axios.isAxiosError(cause) && cause.response?.status === 502) {
        setError('The OTP provider could not deliver the code. Please try again later.')
      } else {
        setError('Could not request a code. Please try again or use password login.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 px-4 py-12">
      <div className="max-w-md w-full">
        <div className="card p-8 md:p-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-3">Welcome Back!</h1>
            <p className="text-gray-600">
              {forgotPassword
                ? 'Verify your email or mobile number to set a new password'
                : loginMethod === 'OTP'
                ? 'Sign in with a one-time code sent to your email or mobile'
                : 'Sign in with your email or mobile number and password'}
            </p>
          </div>

          {error && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6">
              {error}
            </div>
          )}
          {info && !challengeId && (
            <div role="status" className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl mb-6">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="identifier" className="block text-gray-700 font-semibold mb-2">Email or mobile number</label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="input-field"
                placeholder="Enter email address or mobile number"
                disabled={(loginMethod === 'OTP' || forgotPassword) && !!challengeId}
                required
              />
            </div>

            {loginMethod === 'PASSWORD' && !forgotPassword ? (
              <div>
                <label htmlFor="password" className="block text-gray-700 font-semibold mb-2">Password</label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    clearChallenge()
                    setForgotPassword(true)
                    setPassword('')
                    setNewPassword('')
                    setConfirmNewPassword('')
                  }}
                  className="mt-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Forgot password?
                </button>
              </div>
            ) : forgotPassword && challengeId ? (
              <>
                <div>
                  <label htmlFor="code" className="block text-gray-700 font-semibold mb-2">Reset code</label>
                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="input-field text-center tracking-[0.4em] text-lg"
                    placeholder="6-digit code"
                    required
                  />
                  {demoCode && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                      <p className="font-semibold">Local demo code — no email or SMS was sent</p>
                      <p className="mt-1 font-mono text-lg tracking-widest">{demoCode}</p>
                    </div>
                  )}
                  <p className="mt-2 text-sm text-gray-500">{info}</p>
                </div>
                <div>
                  <label htmlFor="new-password" className="block text-gray-700 font-semibold mb-2">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field"
                    placeholder="At least 8 characters"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="confirm-new-password" className="block text-gray-700 font-semibold mb-2">Confirm new password</label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="input-field"
                    placeholder="Re-enter new password"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={clearChallenge}
                  className="text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Change email or mobile number
                </button>
              </>
            ) : challengeId ? (
              <div>
                <label htmlFor="code" className="block text-gray-700 font-semibold mb-2">Verification code</label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field text-center tracking-[0.4em] text-lg"
                  placeholder="6-digit code"
                  required
                />
                {demoCode && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-semibold">Local demo code — no email or SMS was sent</p>
                    <p className="mt-1 font-mono text-lg tracking-widest">{demoCode}</p>
                  </div>
                )}
                <p className="mt-2 text-sm text-gray-500">{info}</p>
                <button
                  type="button"
                  onClick={clearChallenge}
                  className="mt-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                  Change email or mobile number
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                {forgotPassword
                  ? 'We’ll send a reset code to the email or mobile number on your account.'
                  : 'We’ll send a one-time code to the email or mobile number you enter.'}
              </p>
            )}

            <button type="submit" disabled={loading} className="w-full btn-primary">
              {loading
                ? 'Please wait...'
                : forgotPassword
                  ? challengeId ? 'Reset password' : 'Send reset code'
                  : loginMethod === 'PASSWORD'
                  ? 'Login'
                  : challengeId
                    ? 'Verify code and login'
                    : 'Send one-time code'}
            </button>
          </form>

          <div className="mt-6 border-t border-gray-100 pt-5 text-center">
            {forgotPassword ? (
              <button
                type="button"
                onClick={() => {
                  setForgotPassword(false)
                  setLoginMethod('PASSWORD')
                  clearChallenge()
                  setNewPassword('')
                  setConfirmNewPassword('')
                }}
                className="text-sm font-bold text-orange-600 transition hover:text-orange-700"
              >
                Back to login
              </button>
            ) : (
              <>
                <span className="text-sm text-gray-600">
                  {loginMethod === 'OTP' ? 'Prefer to use your password?' : 'Prefer a one-time code?'}
                </span>
                <button
                  type="button"
                  onClick={() => selectLoginMethod(loginMethod === 'OTP' ? 'PASSWORD' : 'OTP')}
                  className="ml-2 inline-flex items-center gap-1 text-sm font-bold text-orange-600 transition hover:text-orange-700"
                >
                  {loginMethod === 'OTP' ? 'Login with password' : 'Login with OTP'}
                  <span aria-hidden="true">→</span>
                </button>
              </>
            )}
          </div>

          <div className="mt-8 text-center">
            <p className="text-gray-600">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-orange-500 font-semibold hover:text-orange-600 hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
