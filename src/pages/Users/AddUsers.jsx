import React, { useEffect, useState } from 'react';
import { X, Upload, Trash2, User as UserIcon } from 'lucide-react';
import { createUser, updateUser } from '../../api/usersApi';

const emptyUserForm = {
  fullname: '',
  email: '',
  password: '',
  phone: '+252',
  role: 'Admin',
  status: 'Active',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB ka hor compression-ka

const resolveUserAvatar = (user) =>
  user?.avatar ||
  user?.avatarUrl ||
  user?.photo ||
  user?.image ||
  user?.profileImage ||
  '';

// Wuxuu sawirka u beddelaa JPEG yar (max 512px) si JSON/base64 uusan u weynaan
const compressImageToBase64 = (file, maxSize = 512, quality = 0.8) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Sawirka lama akhrin karin.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Sawirku waa mid khaldan.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

export default function AddUsers({
  isOpen,
  editingUser = null,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState(emptyUserForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [existingAvatar, setExistingAvatar] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const userId = editingUser?.id || editingUser?._id;
  const isEditing = Boolean(userId);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setImageFile(null);
    setRemoveAvatar(false);

    if (editingUser) {
      const currentAvatar = resolveUserAvatar(editingUser);
      setForm({
        fullname: editingUser.fullname || editingUser.name || '',
        email: editingUser.email || '',
        password: '',
        phone: editingUser.phone || '+252',
        role: editingUser.role || 'Admin',
        status: editingUser.status || 'Active',
      });
      setExistingAvatar(currentAvatar);
      setImagePreview(currentAvatar);
    } else {
      setForm(emptyUserForm);
      setExistingAvatar('');
      setImagePreview('');
    }
  }, [isOpen, editingUser]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Fadlan dooro sawir sax ah (JPG, PNG, WEBP).');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Sawirku waa inuusan ka badnaan 5MB.');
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
    setExistingAvatar('');
    setRemoveAvatar(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    const trimmedName = form.fullname.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();

    try {
      let avatarValue = existingAvatar;

      if (imageFile) {
        avatarValue = await compressImageToBase64(imageFile, 512, 0.8);
      } else if (removeAvatar) {
        avatarValue = '';
      }

      const payload = {
        fullname: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        role: form.role,
        status: form.status,
      };

      if (!isEditing) {
        payload.password = form.password;
        payload.avatar = avatarValue;
      } else {
        if (imageFile || removeAvatar) {
          payload.avatar = avatarValue;
        }
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }
      }

      const saved = isEditing
        ? await updateUser(userId, payload)
        : await createUser(payload);

      const result = saved?.data ?? saved?.result ?? saved;
      onSuccess?.(result, isEditing ? 'updated' : 'created');
      onClose?.();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Waa lagu guul arraysan waayay kaydinta user-ka.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="font-extrabold text-[#072916] text-base">
            {isEditing ? 'Edit User' : 'Add User'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Profile Image Upload */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#f8faf9] border border-gray-200/80">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt={form.fullname || 'User avatar'}
                  className="w-full h-full object-cover"
                  onError={() => setImagePreview('')}
                />
              ) : (
                <UserIcon className="w-7 h-7 text-[#0b7a3e]" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-800">
                Profile Image (Optional)
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                JPG, PNG, WEBP · Auto-resized
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-800 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#0b7a3e]" />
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
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.fullname}
              onChange={(e) => setForm({ ...form, fullname: e.target.value })}
              placeholder="Ali Ahmed"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="ali@gmail.com"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Phone
            </label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+252616890987"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              {isEditing ? 'New Password (optional)' : 'Password'}
            </label>
            <input
              type="password"
              required={!isEditing}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={isEditing ? 'Leave blank to keep current' : '123456'}
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                <option value="Super Admin">Super Admin</option>
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Staff">Staff</option>
                <option value="Accountant">Accountant</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#0b7a3e] hover:bg-[#096232] text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}