import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Loader2 } from "lucide-react";
import { clearAuthSession } from "../../routes/ProtectedRoute";

export default function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    clearAuthSession();

    const timer = setTimeout(() => {
      navigate("/login", { replace: true });
    }, 1000);

    return () => clearTimeout(timer);
  }, [navigate]);

  const handleBackToLogin = () => {
    clearAuthSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
          <LogOut className="w-7 h-7" />
        </div>

        <h1 className="text-xl font-bold text-gray-900">Waad ka baxday</h1>
        <p className="text-sm text-gray-600 mt-1.5">
          Waxaa laguu celinayaa bogga Login-ka...
        </p>

        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mt-5">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Fadlan sug wax yar</span>
        </div>

        <button
          type="button"
          onClick={handleBackToLogin}
          className="mt-6 w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition cursor-pointer"
        >
          Ku laabo Login
        </button>
      </div>
    </div>
  );
}