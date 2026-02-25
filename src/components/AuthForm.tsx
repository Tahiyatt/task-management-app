'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import styles from './AuthForm.module.css';

interface AuthFormProps {
  mode: 'login' | 'register';
}

interface FormErrors {
  email?: string;
  username?: string;
  password?: string;
  general?: string;
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const isRegister = mode === 'register';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const body: Record<string, string> = {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    };

    if (isRegister) {
      body.username = formData.get('username') as string;
    }

    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          // Zod validation errors — map field errors
          setErrors(data.details);
        } else {
          setErrors({ general: data.error ?? 'Something went wrong' });
        }
        return;
      }

      // Store access token in memory (sessionStorage is acceptable for access tokens)
      sessionStorage.setItem('access_token', data.accessToken);
      router.push('/dashboard');
    } catch {
      setErrors({ general: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.logo}>Task<span className={styles.accent}>Flow</span></h1>
          <h2 className={styles.title}>
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {errors.general && (
            <div className={styles.errorBanner} role="alert">
              {errors.general}
            </div>
          )}

          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.[0]}
            required
          />

          {isRegister && (
            <Input
              label="Username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="your_username"
              error={errors.username?.[0]}
              required
            />
          )}

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            placeholder={isRegister ? 'Min. 8 characters, 1 uppercase, 1 number' : '••••••••'}
            error={errors.password?.[0]}
            required
          />

          <Button type="submit" loading={loading} size="lg" style={{ width: '100%' }}>
            {isRegister ? 'Create Account' : 'Sign In'}
          </Button>
        </form>

        <p className={styles.switch}>
          {isRegister ? (
            <>Already have an account? <Link href="/login">Sign in</Link></>
          ) : (
            <>Don&apos;t have an account? <Link href="/register">Sign up</Link></>
          )}
        </p>
      </div>
    </div>
  );
}