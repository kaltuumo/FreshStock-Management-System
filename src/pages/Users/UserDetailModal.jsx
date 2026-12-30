import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  Shield,
  Calendar,
  Clock,
  Hash,
  Pencil,
  User as UserIcon,
} from 'lucide-react';

const resolveAvatar = (user) =>
  user?.avatar ||
  user?.avatarUrl ||
  user?.photo ||
  user?.image ||
  user?.profileImage ||
  '';

const statusClass = (status) => {
  if (status === 'Active') {
    return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
  }
  return 'bg-amber-100 text-amber-800 border border-amber-200';
};

export default function UserDetailModal({ user, onClose, onEdit }) {
  const [imgError, setImgError] = useState(false);

  const avatar = resolveAvatar(user);

  useEffect(() => {
    setImgError(false);
  }, [user?._id, user?.id, avatar]);

  if (!user) return null;

  const fullName = user.fullname || user.name || 'Unnamed User';
  const id = user.id || user._id || '-';

  const createdLabel = user.createdDate
    ? `${user.createdDate}${user.createdTime ? ` · ${user.createdTime}` : ''}`
    : user.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '-';

  const updatedLabel = user.updateDate
    ? `${user.updateDate}${user.updateTime ? ` · ${user.updateTime}` : ''}`
    : '-';

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-[#072916] text-base">
            User Details
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Header Profile */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
              {avatar && !imgError ? (
                <img
                  src={avatar}
                  alt={fullName}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <UserIcon className="w-7 h-7 text-[#0b7a3e]" />
              )}
            </div>

            <div className="min-w-0">
              <h4 className="text-lg font-extrabold text-[#072916] truncate">
                {fullName}
              </h4>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {user.role || 'Staff'}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusClass(
                    user.status
                  )}`}
                >
                  {user.status || 'Active'}
                </span>
              </div>
            </div>
          </div>

          {/* Info Rows */}
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#f8faf9] px-4">
            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Mail className="w-4 h-4 text-[#0b7a3e]" />
                Email
              </span>
              <span className="font-bold text-gray-900 truncate">
                {user.email || '-'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Phone className="w-4 h-4 text-[#0b7a3e]" />
                Phone
              </span>
              <span className="font-bold text-gray-900">
                {user.phone || '-'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Shield className="w-4 h-4 text-[#0b7a3e]" />
                Role
              </span>
              <span className="font-bold text-gray-900">
                {user.role || '-'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Calendar className="w-4 h-4 text-[#0b7a3e]" />
                Created
              </span>
              <span className="font-bold text-gray-900">{createdLabel}</span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Clock className="w-4 h-4 text-[#0b7a3e]" />
                Updated
              </span>
              <span className="font-bold text-gray-900">{updatedLabel}</span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-gray-500">
                <Hash className="w-4 h-4 text-[#0b7a3e]" />
                User ID
              </span>
              <span className="font-mono text-[11px] text-gray-600 truncate max-w-[190px]">
                {id}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onEdit(user);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b7a3e] hover:bg-[#096232] text-white text-xs font-bold cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit User
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}