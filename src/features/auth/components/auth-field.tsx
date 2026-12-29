import type { InputHTMLAttributes } from "react";

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export function AuthField({
  id,
  label,
  error,
  hint,
  className = "",
  ...props
}: AuthFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-white/80">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`h-11 w-full rounded-xl border bg-white/[0.06] px-3.5 text-sm text-white outline-none transition placeholder:text-white/35 disabled:cursor-not-allowed disabled:opacity-60 ${
          error
            ? "border-rose-400/70 focus:border-rose-300 focus:ring-2 focus:ring-rose-400/20"
            : "border-white/10 focus:border-pink-400/70 focus:bg-white/[0.08] focus:ring-2 focus:ring-pink-500/25"
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-rose-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-white/45">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
