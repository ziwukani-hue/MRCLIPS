export function AuthSubmitButton({
  pending,
  idleLabel,
  pendingLabel,
  disabled = false,
}: {
  pending: boolean;
  idleLabel: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#8b5cf6] via-[#d946ef] to-[#ec4899] px-4 text-sm font-semibold text-white shadow-[0_12px_35px_-10px_rgba(236,72,153,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e061c] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100"
    >
      {pending ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
        />
      ) : null}
      {pending ? pendingLabel : idleLabel}
    </button>
  );
}
