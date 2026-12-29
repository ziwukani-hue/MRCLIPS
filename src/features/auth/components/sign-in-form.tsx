"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInAction } from "../actions";
import { INITIAL_AUTH_FORM_STATE } from "../form-state";
import { AuthAlert } from "./auth-alert";
import { AuthConfigNotice } from "./auth-config-notice";
import { AuthField } from "./auth-field";
import { AuthSubmitButton } from "./auth-submit-button";

interface SignInFormProps {
  configured: boolean;
  next: string;
  notice?: string | null;
  initialError?: string | null;
}

export function SignInForm({
  configured,
  next,
  notice = null,
  initialError = null,
}: SignInFormProps) {
  const [state, formAction, pending] = useActionState(
    signInAction,
    INITIAL_AUTH_FORM_STATE,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const formError = state.status === "error" ? state.message : null;
  const showInitialError =
    Boolean(initialError) && state.status !== "error";

  const signUpHref =
    next === "/dashboard"
      ? "/auth/signup"
      : `/auth/signup?next=${encodeURIComponent(next)}`;

  return (
    <div className="flex flex-col gap-5">
      {!configured ? <AuthConfigNotice /> : null}
      {configured && notice ? <AuthAlert tone="info">{notice}</AuthAlert> : null}
      {showInitialError && initialError ? (
        <AuthAlert tone="error">{initialError}</AuthAlert>
      ) : null}
      {formError ? <AuthAlert tone="error">{formError}</AuthAlert> : null}

      <form action={formAction} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <AuthField
          id="signin-email"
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
          id="signin-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={!configured || pending}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors?.password}
        />
        <AuthSubmitButton
          pending={pending}
          disabled={!configured}
          idleLabel="Sign in"
          pendingLabel="Signing in…"
        />
      </form>

      <p className="text-center text-sm text-white/55">
        New to MRCLIPS?{" "}
        <Link
          href={signUpHref}
          className="font-semibold text-pink-300 underline-offset-4 transition-colors hover:text-pink-200 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
