import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import AddExpenses from './AddExpenses';
import UpdateExpense from './UpdateExpense';
import DeleteExpense from './DeleteExpense';
import ExpenseFormCard from './ExpenseFormCard';
import { getAllExpenses } from '../../api/expensesApi';
import {
  Wallet,
  Plus,
  CheckCircle2,
  SquarePen,
  Trash2,
  RefreshCw,
  X,
} from 'lucide-react';

const categoriesList = [
  'Transport',
  'Packaging & Crates',
  'Storage & Cold Room',
  'Salaries & Labor',
  'Utilities',
  'Marketing',
  'Logistics',
  'Rent',
  'Salaries',
];

export default function Expenses() {
  const [activeTab, setActiveTab] = useState('expenses');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [updatingExpense, setUpdatingExpense] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(null);

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllExpenses();
      setExpenses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Expenses-ka ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const showSuccessToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSaveFromForm = (savedDoc) => {
    if (savedDoc && (savedDoc._id || savedDoc.id)) {
      setExpenses((prev) => [savedDoc, ...prev]);
    } else {
      fetchExpenses();
    }
    const label = savedDoc?.category || savedDoc?.title || 'Expense';
    const amt = Number(savedDoc?.amount || 0).toFixed(2);
    showSuccessToast(`Expense saved: ${label} ($${amt})`);
  };

  const handleSaveFromModal = (savedDoc) => {
    if (savedDoc && (savedDoc._id || savedDoc.id)) {
      setExpenses((prev) => [savedDoc, ...prev]);
    } else {
      fetchExpenses();
    }
    setIsAddModalOpen(false);
    const label = savedDoc?.category || savedDoc?.title || 'Expense';
    const amt = Number(savedDoc?.amount || 0).toFixed(2);
    showSuccessToast(`Expense saved: ${label} ($${amt})`);
  };

  const handleUpdated = (updatedDoc) => {
    if (!updatedDoc) {
      fetchExpenses();
      return;
    }
    const updatedId = updatedDoc._id || updatedDoc.id;
    setExpenses((prev) =>
      prev.map((row) =>
        (row._id || row.id) === updatedId ? { ...row, ...updatedDoc } : row
      )
    );
    showSuccessToast('Expense updated successfully.');
  };

  const handleDeleted = (deletedId) => {
    setExpenses((prev) =>
      prev.filter((row) => (row._id || row.id) !== deletedId)
    );
    showSuccessToast('Expense deleted successfully.');
  };

  const totalExpenses = expenses.reduce(
    (sum, item) => sum + (parseFloat(item.amount) || 0),
    0
  );

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#16a34a] text-white flex items-center justify-center shadow-sm shrink-0">
              <Wallet className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
                Expenses
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Track your business expenses from database
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchExpenses}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Expense</span>
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {error}
          </div>
        )}

        {/* Toast Message */}
        {toast && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-[#e6f9ed] border border-[#b7e9ca] text-[#0f5132] text-sm font-medium flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Expense Form Card */}
        <ExpenseFormCard
          categoriesList={categoriesList}
          onSave={handleSaveFromForm}
        />

        {/* Saved Expenses Table */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-extrabold text-[#072916]">
              Expenses History
            </h3>
            <span className="text-sm font-extrabold text-[#0b6b3a] bg-[#e6f9ed] border border-[#b7e9ca] px-3.5 py-1.5 rounded-xl">
              Total: ${totalExpenses.toFixed(2)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-800 font-bold bg-[#fafcfb]">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Note</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-gray-500 text-sm"
                    >
                      Soo raraya expenses-ka database-ka...
                    </td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-gray-500 text-sm"
                    >
                      Weli expense lama kaydin database-ka.
                    </td>
                  </tr>
                ) : (
                  expenses.map((item, idx) => {
                    const id = item._id || item.id;
                    const dateLabel =
                      item.createdDate ||
                      item.date ||
                      (item.createdAt ? String(item.createdAt).slice(0, 10) : '-');

                    return (
                      <tr
                        key={id || idx}
                        className="border-b border-gray-100 last:border-none hover:bg-gray-50/70"
                      >
                        <td className="py-3 px-4 text-gray-700 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 text-gray-800">{dateLabel}</td>
                        <td className="py-3 px-4 font-bold text-gray-900">
                          {item.title || '-'}
                        </td>
                        <td className="py-3 px-4 text-gray-800">
                          {item.category || '-'}
                        </td>
                        <td className="py-3 px-4 text-gray-700">
                          {item.paymentMethod || '-'}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {item.note || item.description || '-'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              (item.status || 'Paid') === 'Paid'
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : (item.status || '') === 'Pending'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-gray-100 text-gray-700 border border-gray-200'
                            }`}
                          >
                            {item.status || 'Paid'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-extrabold text-gray-900">
                          ${Number(item.amount || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setUpdatingExpense(item)}
                              title="Edit Expense"
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white transition cursor-pointer"
                            >
                              <SquarePen className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingExpense(item)}
                              title="Delete Expense"
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Expense Form Modal */}
      <AddExpenses
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        categoriesList={categoriesList}
        onSave={handleSaveFromModal}
      />

      {/* Update Expense Modal */}
      <UpdateExpense
        isOpen={Boolean(updatingExpense)}
        onClose={() => setUpdatingExpense(null)}
        expense={updatingExpense}
        categoriesList={categoriesList}
        onUpdated={handleUpdated}
      />

      {/* Delete Expense Modal */}
      <DeleteExpense
        isOpen={Boolean(deletingExpense)}
        onClose={() => setDeletingExpense(null)}
        expense={deletingExpense}
        onDeleted={handleDeleted}
      />
    </div>
  );
}