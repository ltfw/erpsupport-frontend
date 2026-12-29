import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, LockKeyhole, User } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '../../../contexts/AuthContext'
import './Login.scss'

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { login } = useAuth()

  const update = (field) => (e) => setCredentials({ ...credentials, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(credentials)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Username or password is incorrect.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div data-slot="page" className="sdl-login">
      <aside className="sdl-login__brand" aria-hidden="true">
        <div className="sdl-login__chevron">
          <span className="sdl-login__wing sdl-login__wing--top" />
          <span className="sdl-login__wing sdl-login__wing--bottom" />
        </div>
        <div className="sdl-login__brand-text">
          <p className="sdl-login__product">ERP Support</p>
          <p className="sdl-login__company">PT Satoria Distribusi Lestari</p>
        </div>
      </aside>

      <main className="sdl-login__panel">
        <form className="flex w-full max-w-sm flex-col gap-6" onSubmit={handleSubmit} noValidate>
          <img
            className="h-11 w-auto self-start dark:brightness-0 dark:invert-[0.92]"
            src="/img/logo-sdl.png"
            alt="Satoria Distribusi Lestari"
          />

          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">Use your ERP Support account.</p>
          </div>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="login-username">Username</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <User aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="login-username"
                  autoComplete="username"
                  autoFocus
                  required
                  value={credentials.username}
                  onChange={update('username')}
                />
              </InputGroup>
            </Field>

            <Field>
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <LockKeyhole aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={credentials.password}
                  onChange={update('password')}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>
          </FieldGroup>

          {error && (
            <Alert variant="destructive" role="alert">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" size="lg" disabled={submitting}>
            {submitting && <Spinner data-icon="inline-start" />}
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Can&apos;t sign in? Contact the IT team to reset your account.
          </p>
        </form>
      </main>
    </div>
  )
}

export default Login
