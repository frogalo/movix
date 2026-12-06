"use client";

import { useActionState, use } from "react";
import { resetPasswordAction, type AuthFormState } from "@/app/login/actions";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { AuthShell } from "@/components/auth/AuthShell";
import { ButtonLink, Field, Input } from "@/components/ui";
import { Notice } from "@/components/ui/Notice";

const initialState: AuthFormState = {};

type Props = {
  searchParams: Promise<{ token?: string }>;
};

export default function ResetPasswordPage({ searchParams }: Props) {
  const { token } = use(searchParams);
  const [state, formAction] = useActionState(resetPasswordAction, initialState);

  if (!token) {
    return (
      <AuthShell title="This link doesn't work" description="No reset token was provided. Check the link in your email or request a new one.">
        <ButtonLink href="/forgot-password" variant="primary" size="lg" block>
          Request a new link
        </ButtonLink>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" description="Pick something at least 8 characters long.">
      {state.success ? (
        <div className="space-y-5">
          <Notice tone="success">{state.success}</Notice>
          <ButtonLink href="/login" variant="primary" size="lg" block>
            Sign in
          </ButtonLink>
        </div>
      ) : (
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="token" value={token} />
          <Field label="New password">
            {({ id }) => (
              <Input id={id} name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" required />
            )}
          </Field>
          <Field label="Confirm new password" error={state.error}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat the new password"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                required
              />
            )}
          </Field>
          <AuthSubmitButton label="Save new password" />
        </form>
      )}
    </AuthShell>
  );
}
