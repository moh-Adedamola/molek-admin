import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth"
import { authAPI, profileAPI } from "../api/endpoints"
import { Button } from "../components/ui/Button"
import { Eye, EyeOff } from "lucide-react"

export function Login() {
    useEffect(() => { document.title = "Sign in | MOLEK Admin" }, [])
  const navigate = useNavigate()
  const { login } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({ username: "", password: "" })
  const [showPassword, setShowPassword] = useState(false)

const handleAdminLogin = async (e) => {
  e.preventDefault();
  setError("");
  setLoading(true);

  if (formData.password.length < 8) {
    setError("Password must be at least 8 characters.");
    setLoading(false);
    return;
  }

  try {
    await authAPI.login(formData.username, formData.password);
    
    const profileResponse = await profileAPI.getCurrent();
    // Handle both array and single object response from Django
    const profile = Array.isArray(profileResponse) ? profileResponse[0] : profileResponse;

    const user = {
      username: formData.username,
      full_name: profile?.full_name || `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || formData.username,
      role: profile?.role || "admin",
      id: profile?.id,
      email: profile?.email,
    };

    login(user, "jwt-session");
    navigate("/");
  } catch (err) {

    let errorMsg = "Login failed. Please check your credentials.";

    if (err.response?.status === 403 || err.response?.status === 401) {
      errorMsg = "Invalid username or password.";
    } else if (err.message.includes("Network Error")) {
      errorMsg = "Network error. Check your connection.";
    } else if (err.message.includes("Invalid access token")) {
      errorMsg = "Server returned invalid token. Contact support.";
    }

    setError(errorMsg);
  } finally {
    setLoading(false);
  }
};



  const fieldClass = "w-full text-base px-4 py-3 rounded-lg border border-gray-300 bg-white focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"

  return (
    <div className="min-h-screen bg-cream-soft flex flex-col lg:flex-row">
      <section className="bg-brand text-white px-6 py-8 sm:px-10 lg:w-[44%] lg:min-h-screen lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="flex items-center gap-3">
          <img src="/logo.webp" alt="" className="h-12 w-12 rounded-full bg-white p-1 object-contain" />
          <p className="text-lg font-semibold">MOLEK Schools</p>
        </div>
        <div className="hidden lg:block max-w-sm">
          <p className="text-3xl font-bold leading-tight text-cream">Staff sign-in</p>
          <p className="mt-3 text-base text-blue-100 leading-relaxed">
            Record scores, manage students and fees, and keep the school website up to date.
          </p>
        </div>
        <p className="hidden lg:block text-sm text-blue-200">For school staff only. Parents and students sign in on the school website.</p>
      </section>

      <main className="flex-1 flex items-start lg:items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to the admin</h1>
          <p className="text-sm text-gray-600 mt-1 mb-6">Use the username and password the school gave you.</p>

          {error && (
            <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-username" className="text-sm font-semibold text-gray-800">Username</label>
              <input
                id="login-username"
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
                autoComplete="username"
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-sm font-semibold text-gray-800">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  autoComplete="current-password"
                  className={`${fieldClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded text-gray-500 hover:text-gray-800"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <Button type="submit" loading={loading} className="w-full text-base py-3">
              Sign in
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
