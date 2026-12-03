import api from "./api";

const billingService = {
  getMyInvoices: async () => (await api.get("/invoices/my")).data,
  getPaymentConfig: async () => (await api.get("/payments/config")).data,
  getMyPaymentCode: async (encounterId) =>
    (await api.get(`/invoices/my/payment-code/${encounterId}`)).data,
  getMyMedicinePickup: async (encounterId) =>
    (await api.get(`/invoices/my/medicine-pickup/${encounterId}`)).data,
  getMyBankTransfer: async (invoiceId) =>
    (await api.get(`/invoices/my/${invoiceId}/bank-transfer`)).data,
  lookupPaymentCode: async (code) =>
    (await api.get("/invoices/lookup", { params: { code } })).data,
  getInvoice: async (invoiceId) => (await api.get(`/invoices/${invoiceId}`)).data,
  getBankTransfer: async (invoiceId) =>
    (await api.get(`/invoices/${invoiceId}/bank-transfer`)).data,
  getInvoices: async () => (await api.get("/invoices")).data,
  getBillableEncounters: async () => (await api.get("/invoices/billable-encounters")).data,
  createInvoice: async (encounterId) =>
    (await api.post("/invoices", { encounterId })).data,
  addPayment: async (invoiceId, payment) =>
    (await api.post(`/invoices/${invoiceId}/payments`, payment)).data,
  addRefund: async (paymentId, refund) =>
    (await api.post(`/invoices/payments/${paymentId}/refunds`, refund)).data,
};

export default billingService;
