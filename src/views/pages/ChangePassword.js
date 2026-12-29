import React, { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const ChangePassword = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!oldPassword || !newPassword) {
      setError('Both fields are required.')
      return
    }
    try {
      await axios.post(`${ENDPOINT_URL}auth/changepassword`, {
        oldPassword,
        newPassword,
      })
      setSuccess('Password changed successfully.')
      setOldPassword('')
      setNewPassword('')
      toast.info('Redirecting to Login Page', { duration: 2500 })
      setTimeout(() => {
        logout()
        navigate('/login')
      }, 2500)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to change password.')
    }
  }

  return (
    <div data-slot="page" className="flex justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="border-b">
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="oldPassword">Old Password</FieldLabel>
                <Input
                  type="password"
                  id="oldPassword"
                  autoComplete="current-password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="newPassword">New Password</FieldLabel>
                <Input
                  type="password"
                  id="newPassword"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </Field>
              {error && (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {success && (
                <Alert>
                  <CircleCheck />
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="w-full">
                Change Password
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default ChangePassword
