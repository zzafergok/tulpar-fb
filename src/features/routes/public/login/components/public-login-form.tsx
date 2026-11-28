'use client';

import { useRouter } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { Form, SubmitButton, TextField } from '@/components/forms';
import { toast } from '@/components/core/toast';
import { useLoginMutation } from '@/hooks/use-auth-hooks';
import { ApiError } from '@/lib/api';
import { loginSchema, type LoginFormData } from '@/lib/auth/auth-schema';
import { demoLoginCredentials } from '@/lib/auth/demo-credentials';
import type { PublicLoginCopy } from '../types';

interface PublicLoginFormProps {
  copy: PublicLoginCopy;
}

export function PublicLoginForm({ copy }: PublicLoginFormProps) {
  const router = useRouter();
  const loginMutation = useLoginMutation();

  const handleSubmit = async (data: LoginFormData) => {
    try {
      const result = await loginMutation.mutateAsync({
        ...data,
        isAdmin: false,
      });
      toast.success(result.message ?? 'Giriş başarılı');
      router.push('/home');
      router.refresh();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Giriş yapılamadı';
      toast.error(message);
    }
  };

  return (
    <div className="space-y-4">
      <Form
        schema={loginSchema}
        defaultValues={{ ...demoLoginCredentials.user, isAdmin: false }}
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <TextField
          name="email"
          label={copy.emailLabel}
          placeholder={copy.emailPlaceholder}
          type="email"
          required
        />
        <TextField
          name="password"
          label={copy.passwordLabel}
          placeholder={copy.passwordPlaceholder}
          type="password"
          required
        />
        <SubmitButton
          isLoading={loginMutation.isPending}
          fullWidth
          className="rounded-none font-bold uppercase tracking-widest"
        >
          <LogIn className="mr-2 h-4 w-4" />
          {copy.submitLabel}
        </SubmitButton>
      </Form>
    </div>
  );
}
