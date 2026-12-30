import React, { useEffect, useMemo, useState } from 'react';
import { Search, Bell, ChevronDown, Menu } from 'lucide-react';

const STORAGE_KEYS = ['user', 'currentUser', 'authUser', 'loggedInUser'];

const resolveAvatar = (user) =>
  user?.avatar ||
  user?.avatarUrl ||
  user?.photo ||
  user?.image ||
  user?.profileImage ||
  '';

const readStoredUser = () => {
  if (typeof window === 'undefined') return null;

  for (const key of STORAGE_KEYS) {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      const candidate = parsed?.user || parsed?.data?.user || parsed?.data || parsed;
      if (candidate && typeof candidate === 'object') {
        return candidate;
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return null;
};

export default function Topbar({
  setSidebarOpen = () => {},
  searchValue = '',
  onSearchChange = () => {},
  notificationsCount = 2,
  user: userProp = null,
  userName,
  userRole,
  userAvatar,
}) {
  const [storedUser, setStoredUser] = useState(() => readStoredUser());
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const syncUser = () => {
      setStoredUser(readStoredUser());
      setImgError(false);
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('auth-user-updated', syncUser);

    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('auth-user-updated', syncUser);
    };
  }, [userProp]);

  const activeUser = userProp || storedUser || {};

  const displayName =
    userName ||
    activeUser?.fullname ||
    activeUser?.fullName ||
    activeUser?.name ||
    activeUser?.email ||
    'Admin';

  const displayRole =
    userRole ||
    activeUser?.role ||
    activeUser?.userRole ||
    'Staff';

  const rawAvatar = userAvatar || resolveAvatar(activeUser);

  const fallbackAvatar = useMemo(
    () =>
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        displayName
      )}&background=facc15&color=073b1d&bold=true`,
    [displayName]
  );

  const avatarSrc = rawAvatar && !imgError ? rawAvatar : fallbackAvatar;

  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-3 w-full max-w-md">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden p-2.5 bg-white rounded-xl shadow-sm border border-gray-200 text-gray-700"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search anything..."
            className="w-full bg-[#e9eeeb] text-sm text-gray-700 placeholder-gray-500 pl-10 pr-4 py-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#22c55e]/40"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 self-end sm:self-auto">
        <button
          type="button"
          className="relative p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 cursor-pointer"
        >
          <Bell className="w-5 h-5 text-gray-700" />
          {notificationsCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {notificationsCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2.5 cursor-pointer">
          <img
            src={avatarSrc}
            alt={displayName}
            onError={() => setImgError(true)}
            className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0"
          />
          <div className="leading-tight text-left">
            <p className="text-sm font-semibold text-gray-800">{displayName}</p>
            <p className="text-[11px] font-medium text-emerald-700">
              {displayRole}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-500" />
        </div>
      </div>
    </header>
  );
}