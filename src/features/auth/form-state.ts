export type AuthFormStatus = "idle" | "error" | "success";

export interface AuthFieldErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface AuthFormState {
  status: AuthFormStatus;
  /** Form-level error or success message shown in an alert. */
  message: string | null;
  fieldErrors?: AuthFieldErrors;
  /** Submitted email, kept so the form can preserve it after a failure. */
  email?: string;
}

export const INITIAL_AUTH_FORM_STATE: AuthFormState = {
  status: "idle",
  message: null,
};
