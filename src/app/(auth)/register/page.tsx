import { AuthForm } from '@/components/AuthForm';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Create Account · TaskFlow' };

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}