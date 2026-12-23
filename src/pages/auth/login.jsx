import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithUsersApi } from "../../api/authApi";
import {
  Leaf,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Package,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Fadlan geli Email iyo Password.");
      return;
    }

    setLoading(true);
    try {
      const user = await loginWithUsersApi(cleanEmail, password);

      if (remember) {
        localStorage.setItem("user", JSON.stringify(user));
      } else {
        sessionStorage.setItem("user", JSON.stringify(user));
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Login-ku wuu fashilmay."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#eaf2ec] p-4 sm:p-6">
      {/* HAL CONTAINER OO DHEXE */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-green-950/15 overflow-hidden flex flex-col lg:flex-row border border-green-900/10">
        {/* LEFT SIDE */}
        <div className="hidden lg:flex lg:w-[48%] bg-[#073b2c] relative overflow-hidden flex-col justify-between p-8 xl:p-10 text-white">
          {/* Background Glow */}
          <div className="absolute w-72 h-72 bg-green-500/15 rounded-full -top-16 -left-16 blur-3xl"></div>
          <div className="absolute w-72 h-72 bg-green-400/15 rounded-full -bottom-16 -right-16 blur-3xl"></div>

          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-green-950/30">
              <Leaf size={28} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                FreshStock
              </h1>
              <p className="text-green-200 text-sm font-semibold">
                Management System
              </p>
            </div>
          </div>

          {/* Center Content */}
          <div className="relative z-10 my-6">
            <div className="w-36 h-36 rounded-full bg-green-400/10 flex items-center justify-center mx-auto mb-6 border-2 border-green-300/20 shadow-inner">
              <div className="text-7xl drop-shadow-md">🥑</div>
            </div>

            <h2 className="text-4xl font-extrabold leading-tight mb-3 text-center">
              Manage Your{" "}
              <span className="text-green-400">Avocado</span> Business Smarter.
            </h2>

            <p className="text-green-100/90 text-base font-medium leading-6 text-center max-w-sm mx-auto">
              Track your stock, manage sales, monitor expenses and grow your
              business with one simple system.
            </p>

            {/* Feature Cards */}
            <div className="grid grid-cols-2 gap-3.5 mt-7">
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4">
                <Package className="text-green-400 mb-2" size={24} strokeWidth={2.5} />
                <h3 className="text-base font-bold">Stock Control</h3>
                <p className="text-sm font-medium text-green-100/80 mt-0.5 leading-snug">
                  Manage your inventory easily.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4">
                <ShieldCheck className="text-green-400 mb-2" size={24} strokeWidth={2.5} />
                <h3 className="text-base font-bold">Secure System</h3>
                <p className="text-sm font-medium text-green-100/80 mt-0.5 leading-snug">
                  Keep your business organized.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Left */}
          <p className="relative z-10 text-green-200/80 text-sm font-semibold text-center">
            © 2026 FreshStock Management System.
          </p>
        </div>

        {/* RIGHT SIDE */}
        <div className="w-full lg:w-[52%] flex items-center justify-center p-7 sm:p-10 bg-white">
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="lg:hidden flex items-center gap-3 mb-7">
              <div className="w-12 h-12 bg-[#087443] rounded-xl flex items-center justify-center text-white shadow-md">
                <Leaf size={26} strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#073b2c]">
                  FreshStock
                </h1>
                <p className="text-sm font-semibold text-gray-500">
                  Management System
                </p>
              </div>
            </div>

            {/* Header */}
            <div className="mb-6">
              <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200/70 text-green-800 px-4 py-1.5 rounded-full text-sm font-bold mb-4">
                <Leaf size={16} strokeWidth={2.5} />
                Welcome to FreshStock
              </div>

              <h2 className="text-4xl font-extrabold text-[#0f3528] mb-2 tracking-tight">
                Welcome Back!
              </h2>

              <p className="text-gray-600 text-base font-semibold">
                Please login to access your business dashboard.
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {/* EMAIL */}
              <div>
                <label className="block text-base font-bold text-gray-800 mb-1.5">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={21}
                    strokeWidth={2.2}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="w-full h-14 pl-12 pr-4 rounded-xl border-2 border-gray-200 bg-gray-50/50 text-base font-semibold text-gray-800 placeholder:font-medium placeholder:text-gray-400 outline-none focus:bg-white focus:border-[#087443] focus:ring-4 focus:ring-green-100 transition disabled:opacity-60"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-base font-bold text-gray-800 mb-1.5">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={21}
                    strokeWidth={2.2}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="w-full h-14 pl-12 pr-12 rounded-xl border-2 border-gray-200 bg-gray-50/50 text-base font-semibold text-gray-800 placeholder:font-medium placeholder:text-gray-400 outline-none focus:bg-white focus:border-[#087443] focus:ring-4 focus:ring-green-100 transition disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-green-700 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff size={21} strokeWidth={2.2} />
                    ) : (
                      <Eye size={21} strokeWidth={2.2} />
                    )}
                  </button>
                </div>
              </div>

              {/* REMEMBER */}
              <div className="flex items-center justify-between pt-1 pb-2 text-base">
                <label className="flex items-center gap-2.5 text-gray-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    disabled={loading}
                    className="w-4.5 h-4.5 accent-[#087443] rounded cursor-pointer"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setError(
                      "Fadlan la xiriir Admin-ka si laguu beddelo password-ka."
                    )
                  }
                  className="font-bold text-[#087443] hover:text-[#054e2c] transition cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-[#087443] hover:bg-[#065c35] active:scale-[0.99] text-white text-lg rounded-xl font-extrabold flex items-center justify-center gap-2.5 shadow-lg shadow-green-900/20 transition duration-200 cursor-pointer disabled:opacity-60"
              >
                {loading ? "Signing In..." : "Sign In"}
                <ArrowRight size={22} strokeWidth={2.5} />
              </button>
            </form>

            {/* Divider */}
            <div className="mt-7 flex items-center gap-3">
              <div className="h-px bg-gray-200 flex-1"></div>
              <span className="text-xs font-bold tracking-wider text-gray-400">
                BUSINESS MANAGEMENT
              </span>
              <div className="h-px bg-gray-200 flex-1"></div>
            </div>

            <p className="text-center text-sm font-semibold text-gray-500 mt-4">
              FreshStock Management System © 2026
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;