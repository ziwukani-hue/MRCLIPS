"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signUpAction } from "../actions";
import { INITIAL_AUTH_FORM_STATE } from "../form-state";
import { validateNewPassword, MIN_PASSWORD_LENGTH } from "../validation";
import { AuthAlert } from "./auth-alert";
import { AuthConfigNotice } from "./auth-config-notice";
import { AuthField } from "./auth-field";
import { AuthSubmitButton } from "./auth-submit-button";

interface SignUpFormProps {
  configured: boolean;
  next: string;
}

export function SignUpForm({ configured, next }: SignUpFormProps) {
  const [formKey, setFormKey] = useState(0);

  return (
    <SignUpFormFields
      key={formKey}
      configured={configured}
      next={next}
      onReset={() => setFormKey((key) => key + 1)}
    />
  );
}

function SignUpFormFields({
  configured,
  next,
  onReset,
}: SignUpFormProps & { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(
    signUpAction,
    INITIAL_AUTH_FORM_STATE,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const signInHref =
    next === "/dashboard" ? "/auth" : `/auth?next=${encodeURIComponent(next)}`;

  if (state.status === "success" && state.message) {
    return (
      <div className="flex flex-col gap-5">
        <AuthAlert tone="success">{state.message}</AuthAlert>
        <Link
          href={signInHref}
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-linear-to-r from-[#8b5cf6] via-[#d946ef] to-[#ec4899] px-4 text-sm font-semibold text-white shadow-[0_12px_35px_-10px_rgba(236,72,153,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e061c]"
        >
          Go to sign in
        </Link>
        <p className="text-center text-sm text-white/55">
          Used the wrong email?{" "}
          <button
            type="button"
            onClick={onReset}
            className="font-semibold text-pink-300 underline-offset-4 transition-colors hover:text-pink-200 hover:underline"
          >
            Start over
          </button>
        </p>
      </div>
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const formError = state.status === "error" ? state.message : null;

  return (
    <div className="flex flex-col gap-5">
      {!configured ? <AuthConfigNotice /> : null}
      {formError ? <AuthAlert tone="error">{formError}</AuthAlert> : null}

      <form action={formAction} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <AuthField
          id="signup-email"
          name="email"
          type="email"
          label="Email"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          required
          disabled={!configured || pending}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors?.email}
        />
        <AuthField
          id="signup-password"
          name="password"
          type="password"
          label="Password"
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
          required
          disabled={!configured || pending}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors?.password}
          hint={
            password
              ? validateNewPassword(password)
                ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
                : "Password length looks good."
              : `Use at least ${MIN_PASSWORD_LENGTH} characters.`
          }
        />
        <AuthField
          id="signup-confirm-password"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          required
          disabled={!configured || pending}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={fieldErrors?.confirmPassword}
        />
        <AuthSubmitButton
          pending={pending}
          disabled={!configured}
          idleLabel="Create account"
          pendingLabel="Creating account…"
        />
      </form>

      <p className="text-center text-sm text-white/55">
        Already have an account?{" "}
        <Link
          href={signInHref}
          className="font-semibold text-pink-300 underline-offset-4 transition-colors hover:text-pink-200 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
