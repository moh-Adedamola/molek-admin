export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const baseStyles = "font-semibold rounded-xl transition-colors duration-150 flex items-center justify-center gap-2"

  // One look per job: navy for the main action, grey for secondary, red only for destructive.
  const variants = {
    primary: "bg-brand hover:bg-brand-dark text-white",
    secondary: "bg-gray-100 text-gray-900 border border-gray-300 hover:bg-gray-200",
    danger: "bg-red-700 hover:bg-red-800 text-white",
    outline: "border-2 border-brand text-brand hover:bg-blue-50",
  }

  const sizes = {
    sm: "px-3 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  }

  return (
    <button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
      {...props}
    >
      {loading && <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />}
      {children}
    </button>
  )
}
