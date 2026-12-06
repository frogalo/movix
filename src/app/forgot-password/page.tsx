"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction, type AuthFormState } from "@/app/login/actions";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { AuthShell } from "@/components/auth/AuthShell";
import { ButtonLink, Field, Input } from "@/components/ui";
import { Notice } from "@/components/ui/Notice";

const initialState: AuthFormState = {};

export default function ForgotPasswordPage() {
  const [state, formAction] = useActionState(forgotPasswordAction, initialState);

  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email you signed up with and we'll send you a reset link."
      footer={
        <Link href="/login" className="text-primary-container hover:text-primary-fixed hover:underline">
          Back to sign in
        </Link>
      }
    >
      {state.success ? (
        <div className="space-y-5">
          <Notice tone="success">{state.success}</Notice>
          <ButtonLink href="/login" variant="primary" size="lg" block>
            Back to sign in
          </ButtonLink>
        </div>
      ) : (
        <form action={formAction} className="space-y-5">
          <Field label="Email" error={state.error}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                required
              />
            )}
          </Field>
          <AuthSubmitButton label="Send reset link" />
        </form>
      )}
    </AuthShell>
  );
}
