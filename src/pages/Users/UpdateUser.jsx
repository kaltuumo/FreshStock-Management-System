import React, { useEffect, useState } from 'react';
import { X, Upload, Trash2, User as UserIcon } from 'lucide-react';
import { updateUser } from '../../api/usersApi'; // U waafaji jidka faylkaaga

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB
const AVATAR_BACKUP_KEY = 'freshstock_user_avatars_v1';

const emptyForm = {
  fullname: '',
  email: '',
  password: '',
  phone: '+252',
  role: 'Admin',
  status: 'Active',
  avatarUrl: '',
};

const resolveUserAvatar = (user) => {
  const id = user?.id || user?._id;
  let backup = '';
  if (id) {
    try {
      const map = JSON.parse(localStorage.getItem(AVATAR_BACKUP_KEY) || '{}');
      backup = map[String(id)] || '';
    } catch {
      backup = '';
    }
  }
  return (
    user?.avatar ||
    user?.avatarUrl ||
    user?.photo ||
    user?.image ||
    user?.profileImage ||
    backup ||
    ''
  );
};

const saveLocalAvatar = (id, avatar) => {
  if (!id) return;
  try {
    const map = JSON.parse(localStorage.getItem(AVATAR_BACKUP_KEY) || '{}');
    if (avatar) map[String(id)] = avatar;
    else delete map[String(id)];
    localStorage.setItem(AVATAR_BACKUP_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Sawirka lama akhrin karin.'));
    reader.readAsDataURL(file);
  });

export default function UpdateUser({ isOpen, user = null, onClose, onSuccess }) {
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const userId = user?.id || user?._id;

  useEffect(() => {
    if (!isOpen || !user) return;
    setErrorMsg('');
    setImageFile(null);
    setRemoveAvatar(false);

    const existingAvatar = resolveUserAvatar(user);
    setForm({
      fullname: user.fullname || user.name || '',
      email: user.email || '',
      password: '',
      phone: user.phone || '+252',
      role: user.role || 'Admin',
      status: user.status || 'Active',
      avatarUrl: existingAvatar,
    });
    setImagePreview(existingAvatar);
  }, [isOpen, user]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  if (!isOpen || !user) return null;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Fadlan dooro sawir sax ah (JPG, PNG, WEBP).');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Sawirku waa inuusan ka badnaan 2MB.');
      return;
    }

    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    setErrorMsg('');
    setRemoveAvatar(false);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    setRemoveAvatar(true);
    setForm((prev) => ({ ...prev, avatarUrl: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    const trimmedName = form.fullname.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();

    let nextAvatar = form.avatarUrl || '';
    if (imageFile) {
      nextAvatar = await fileToBase64(imageFile);
    } else if (removeAvatar) {
      nextAvatar = '';
    }

    const payload = {
      fullname: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      role: form.role,
      status: form.status,
    };

    if (imageFile || removeAvatar) {
      payload.avatar = nextAvatar;
    }

    if (form.password.trim()) {
      payload.password = form.password.trim();
    }

    try {
      const updated = await updateUser(userId, payload);
      const result = updated?.result || updated;
      saveLocalAvatar(userId, nextAvatar);
      onSuccess?.({ ...result, avatar: result?.avatar ?? nextAvatar });
      onClose?.();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || '';
      if (msg.toLowerCase().includes('"avatar" is not allowed')) {
        try {
          const { avatar, ...safePayload } = payload;
          const updated = await updateUser(userId, safePayload);
          const result = updated?.result || updated;
          saveLocalAvatar(userId, nextAvatar);
          onSuccess?.({ ...result, avatar: nextAvatar });
          onClose?.();
          return;
        } catch (retryErr) {
          setErrorMsg(
            retryErr?.response?.data?.message ||
              retryErr?.message ||
              'Waa lagu guul arraysan waayay cusboonaysiinta user-ka.'
          );
        }
      } else {
        setErrorMsg(
          msg || 'Waa lagu guul arraysan waayay cusboonaysiinta user-ka.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
          <h3 className="font-extrabold text-[#072916] text-base">Edit User</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form
          id="update-user-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-3.5"
        >
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Profile Image Upload */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#f8faf9] border border-gray-200/80">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 overflow-hidden flex items-center justify-center shrink-0">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt={form.fullname || 'User avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-6 h-6 text-[#2563eb]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-800">
                Profile Image (Optional)
              </p>
              <p className="text-[11px] text-gray-500">JPG, PNG, WEBP · Max 2MB</p>

              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-800 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#2563eb]" />
                  <span>{imagePreview ? 'Change' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    disabled={submitting}
                    className="hidden"
                  />
                </label>

                {imagePreview && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.fullname}
                onChange={(e) => setForm({ ...form, fullname: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Phone
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                New Password (optional)
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Leave blank to keep current"
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              >
                <option value="Super Admin">Super Admin</option>
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Staff">Staff</option>
                <option value="Accountant">Accountant</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/70 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="update-user-form"
            disabled={submitting}
            className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Updating...' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
}