import api from "./api";

const billingService = {
  getMyInvoices: async () => (await api.get("/invoices/my")).data,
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
