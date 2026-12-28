
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { returnsApi } from "../../api/returnsApi";
import { getAllCustomers } from "../../api/customersApi";
import { getSales } from "../../api/salesApi";

const INITIAL_FORM = {
  type: "Customer",
  status: "Pending",
  partyId: "",
  partyName: "",
  invoiceId: "",
  address: "",
  product: "Avocado (Fresh)",
  qty: "5",
  date: "Dec 28, 2026",
  condition: "Damaged",
  refundAmount: "0.00",
  reason: "",
  note: "",
};

const SAMPLE_INVOICES = [
  { id: "INV-1001", label: "INV-1001 — Customer Order" },
  { id: "INV-1002", label: "INV-1002 — Wholesale Box" },
  { id: "INV-1003", label: "INV-1003 — Fresh Market" },
];

const normalizeCustomers = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.result)) return response.result;
  return [];
};

const extractSales = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.sales)) return response.sales;
  if (Array.isArray(response?.data?.sales)) return response.data.sales;
  if (Array.isArray(response?.result)) return response.result;
  return [];
};

const toNumber = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const number = Number(value.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(number) ? number : 0;
  }

  return 0;
};

const getSaleAmount = (sale) => {
  const amount =
    sale?.amount ??
    sale?.totalAmount ??
    sale?.grandTotal ??
    sale?.total ??
    sale?.totalSales;

  if (amount !== undefined && amount !== null && amount !== "") {
    return toNumber(amount);
  }

  const items = Array.isArray(sale?.items) ? sale.items : [];

  return items.reduce((sum, item) => {
    const qty = toNumber(item?.quantity ?? item?.qty);
    const price = toNumber(item?.unitPrice ?? item?.price);
    return sum + qty * price;
  }, 0);
};

const getTotalSales = (response) => {
  const sales = extractSales(response).filter(
    (sale) =>
      String(sale?.status ?? "").trim().toLowerCase() !== "cancelled"
  );

  if (sales.length > 0) {
    return sales.reduce((sum, sale) => sum + getSaleAmount(sale), 0);
  }

  const stats =
    response?.stats ??
    response?.data?.stats ??
    response?.result?.stats ??
    {};

  return toNumber(stats.totalSales ?? stats.totalAmount ?? 0);
};

export default function AddReturn({
  isOpen,
  defaultType = "Customer",
  invoices = SAMPLE_INVOICES,
  suppliers = [],
  onClose,
  onCreated,
}) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [customers, setCustomers] = useState([]);
  const [totalSales, setTotalSales] = useState(0);

  const [loadingParties, setLoadingParties] = useState(false);
  const [loadingSales, setLoadingSales] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const nextType =
      defaultType === "Supplier" ? "Supplier" : "Customer";

    setErrorMsg("");
    setTotalSales(0);

    setFormData({
      ...INITIAL_FORM,
      type: nextType,
    });

    let active = true;

    const fetchCustomers = async () => {
      try {
        setLoadingParties(true);

        const response = await getAllCustomers();
        const customerList = normalizeCustomers(response);

        if (active) {
          setCustomers(customerList);
        }
      } catch (error) {
        console.error("Failed to load customers:", error);

        if (active) {
          setCustomers([]);
          setErrorMsg(
            "Unable to load customers. Please refresh and try again."
          );
        }
      } finally {
        if (active) setLoadingParties(false);
      }
    };

    const fetchSales = async () => {
      try {
        setLoadingSales(true);

        const response = await getSales();
        const amount = getTotalSales(response);

        if (active) {
          setTotalSales(amount);
        }

        console.log("Total Sales:", amount);
      } catch (error) {
        console.error("Failed to load sales:", error);

        if (active) {
          setTotalSales(0);
        }
      } finally {
        if (active) setLoadingSales(false);
      }
    };

    fetchCustomers();
    fetchSales();

    return () => {
      active = false;
    };
  }, [isOpen, defaultType]);

  if (!isOpen) return null;

  const isCustomer = formData.type === "Customer";

  // Kaliya Cancelled ayaa refund ahaan loo xisaabinayaa.
  const isCustomerRefund =
    isCustomer && formData.status === "Cancelled";

  const partyOptions = isCustomer ? customers : suppliers;

  const getPartyId = (item) =>
    item?._id ?? item?.id ?? "";

  const getPartyName = (item) =>
    item?.fullname ??
    item?.name ??
    item?.companyName ??
    "Unnamed";

  const getPartyInvoice = (item) =>
    item?.invoiceNumber ??
    item?.invoice ??
    item?.invoiceId ??
    "";

  const getPartyAddress = (item) =>
    item?.address ??
    item?.location ??
    "";

  const handleTypeChange = (nextType) => {
    setFormData((prev) => ({
      ...prev,
      type: nextType,
      partyId: "",
      partyName: "",
      invoiceId: "",
      address: "",
      refundAmount: "0.00",
    }));

    setErrorMsg("");
  };

  const handlePartySelect = (e) => {
    const selectedId = e.target.value;

    const found = partyOptions.find(
      (item) =>
        String(getPartyId(item)) === String(selectedId)
    );

    setFormData((prev) => ({
      ...prev,
      partyId: selectedId,
      partyName: found ? getPartyName(found) : "",
      invoiceId: found ? getPartyInvoice(found) : "",
      address: found ? getPartyAddress(found) : "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qtyNum = Math.abs(Number(formData.qty));
    const refundNum = Number(formData.refundAmount);

    if (
      !formData.product.trim() ||
      !qtyNum ||
      !Number.isFinite(qtyNum)
    ) {
      setErrorMsg("Please enter a valid product and quantity.");
      return;
    }

    if (isCustomer && !formData.partyId) {
      setErrorMsg("Please select a customer.");
      return;
    }

    if (!Number.isFinite(refundNum) || refundNum < 0) {
      setErrorMsg("Please enter a valid refund amount.");
      return;
    }

    if (isCustomerRefund && refundNum <= 0) {
      setErrorMsg(
        "Cancelled Return requires a refund amount greater than zero."
      );
      return;
    }

    if (isCustomerRefund && refundNum > totalSales) {
      setErrorMsg(
        "Refund amount cannot be greater than Total Sales."
      );
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");

      const payload = {
        type: formData.type,
        status: formData.status,

        ...(isCustomer
          ? {
              customerId: formData.partyId || undefined,
              customerName: formData.partyName || undefined,
              customerAddress: formData.address.trim() || undefined,
            }
          : {
              supplierId: formData.partyId || undefined,
              supplierName: formData.partyName || undefined,
            }),

        invoiceId: formData.invoiceId || undefined,
        invoiceNumber: formData.invoiceId || undefined,
        address: formData.address.trim() || undefined,

        product: formData.product.trim(),
        qty: qtyNum,
        date: formData.date.trim() || "Dec 28, 2026",
        condition: formData.condition,

        // Kaliya Customer + Cancelled ayaa refund leh.
        refundAmount: isCustomerRefund ? refundNum : 0,

        reason: formData.reason.trim(),
        note: formData.note.trim(),
      };

      console.log("Create Return Payload:", payload);

      const response = await returnsApi.createReturn(payload);

      if (response?.success) {
        window.dispatchEvent(new Event("returns:updated"));

        onCreated?.(formData.type);
        onClose?.();
      } else {
        setErrorMsg(
          response?.message || "Failed to save return."
        );
      }
    } catch (error) {
      console.error("Create Return Error:", error);

      setErrorMsg(
        error.response?.data?.message ||
          error.message ||
          "Error saving return."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 shadow-xl border border-slate-200">

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            New Return
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Return Type & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Return Type
              </label>

              <select
                value={formData.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Customer">Customer</option>
                <option value="Supplier">Supplier</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Status
              </label>

              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: e.target.value,
                    refundAmount:
                      e.target.value === "Cancelled"
                        ? prev.refundAmount
                        : "0.00",
                  }))
                }
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Customer Refund Sales Deduction */}
          {isCustomerRefund && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Total Sales ($)
                </label>

                <input
                  type="text"
                  readOnly
                  value={
                    loadingSales
                      ? "Loading Total Sales..."
                      : `$${totalSales.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                  }
                  className="w-full border border-emerald-200 rounded-xl px-3.5 py-2.5 text-sm font-bold bg-white text-slate-800"
                />

                <p className="text-[11px] text-slate-500 mt-1">
                  Total Sales-ka hadda API-ga laga soo akhriyey.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Refund Amount ($)
                </label>

                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={totalSales}
                  required={isCustomerRefund}
                  value={formData.refundAmount}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      refundAmount: e.target.value,
                    }))
                  }
                  placeholder="Enter refund amount"
                  className="w-full border border-emerald-300 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between border-t border-emerald-200 pt-3">
                <span className="text-xs font-semibold text-slate-600">
                  Estimated Net Sales
                </span>

                <span className="text-lg font-extrabold text-emerald-700">
                  {loadingSales
                    ? "..."
                    : `$${Math.max(
                        0,
                        totalSales - toNumber(formData.refundAmount)
                      ).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                </span>
              </div>
            </div>
          )}

          {/* Customer / Supplier */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Customer / Supplier
            </label>

            {partyOptions.length > 0 || isCustomer ? (
              <select
                value={formData.partyId}
                onChange={handlePartySelect}
                disabled={isCustomer && loadingParties}
                required={isCustomer}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-50"
              >
                <option value="">
                  {isCustomer
                    ? loadingParties
                      ? "Loading customers..."
                      : "Select Customer"
                    : "Select Supplier"}
                </option>

                {partyOptions.map((item) => {
                  const id = String(getPartyId(item));

                  return (
                    <option key={id} value={id}>
                      {getPartyName(item)}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="text"
                value={formData.partyName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    partyName: e.target.value,
                  }))
                }
                placeholder="Supplier name"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            )}

            {isCustomer && !loadingParties && customers.length === 0 && (
              <p className="text-xs text-red-500 mt-1.5">
                No customers found. Please check Customers API.
              </p>
            )}
          </div>

          {/* Related Invoice & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Related Invoice
              </label>

              {isCustomer ? (
                <input
                  type="text"
                  value={formData.invoiceId}
                  readOnly
                  placeholder="Select customer first"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 text-slate-800"
                />
              ) : (
                <select
                  value={formData.invoiceId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      invoiceId: e.target.value,
                    }))
                  }
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800"
                >
                  <option value="">Select Invoice</option>

                  {invoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.label || invoice.id}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Address
              </label>

              <input
                type="text"
                value={formData.address}
                readOnly={isCustomer}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    address: e.target.value,
                  }))
                }
                placeholder="Hodan, Mogadishu"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 text-slate-800"
              />
            </div>
          </div>

          {/* Product */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Product
            </label>

            <input
              type="text"
              required
              value={formData.product}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  product: e.target.value,
                }))
              }
              placeholder="Avocado (Fresh)"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Quantity & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Return Quantity
              </label>

              <input
                type="number"
                min="1"
                required
                value={formData.qty}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    qty: e.target.value,
                  }))
                }
                placeholder="5"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Return Date
              </label>

              <input
                type="text"
                value={formData.date}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    date: e.target.value,
                  }))
                }
                placeholder="Dec 28, 2026"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Condition */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Product Condition
            </label>

            <select
              value={formData.condition}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  condition: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800"
            >
              <option value="Damaged">Damaged</option>
              <option value="Expired">Expired</option>
              <option value="Good">Good</option>
            </select>
          </div>

          {/* Refund Amount */}
          {!isCustomerRefund && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Refund Amount ($)
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.refundAmount}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    refundAmount: e.target.value,
                  }))
                }
                placeholder="0.00"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Return Reason
            </label>

            <input
              type="text"
              value={formData.reason}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  reason: e.target.value,
                }))
              }
              placeholder="Damaged product"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Note
            </label>

            <textarea
              rows={2}
              value={formData.note}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  note: e.target.value,
                }))
              }
              placeholder="Additional information..."
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                submitting ||
                (isCustomer && loadingParties) ||
                (isCustomerRefund && loadingSales)
              }
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Saving..." : "Save Return"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
