import api from "./api";

async function request(path, options = {}) {
  try {
    const response = await api.request({
      url: path,
      method: options.method || "GET",
      data: options.body,
      headers: options.headers,
    });
    return response.data || null;
  } catch (error) {
    const data = error.response?.data;
    throw new Error(
      typeof data === "string" && data
        ? data
        : data?.message || data?.title || error.message || "Có lỗi xảy ra khi gọi API.",
      { cause: error },
    );
  }
}
function jsonRequest(method, body) {
  return {
    method,
    body: JSON.stringify(body),
  };
}

const medicalModuleService = {
  getMedicines({ keyword, onlyActive = false } = {}) {
    const params = new URLSearchParams({ onlyActive: String(onlyActive) });
    if (keyword?.trim()) params.set("keyword", keyword.trim());
    return request(`/Medicines?${params}`);
  },

  createMedicine(data) {
    return request("/Medicines", jsonRequest("POST", data));
  },

  updateMedicine(id, data) {
    return request(`/Medicines/${id}`, jsonRequest("PUT", data));
  },

  deleteMedicine(id) {
    return request(`/Medicines/${id}`, { method: "DELETE" });
  },

  getMedicalRecord(id) {
    return request(`/MedicalRecords/${id}`);
  },

  getMedicalRecordsByPatient(patientId) {
    return request(`/MedicalRecords/patient/${patientId}`);
  },

  getMedicalRecordsByDoctor(doctorId) {
    return request(`/MedicalRecords/doctor/${doctorId}`);
  },

  searchMedicalRecordLookup(type, name) {
    const params = new URLSearchParams({ type, name });
    return request(`/MedicalRecords/lookup?${params}`);
  },

  createMedicalRecord(data) {
    return request("/MedicalRecords", jsonRequest("POST", data));
  },

  updateMedicalRecord(id, data) {
    return request(`/MedicalRecords/${id}`, jsonRequest("PUT", data));
  },

  getDiagnosesByMedicalRecord(medicalRecordId) {
    return request(`/Diagnoses/medicalrecord/${medicalRecordId}`);
  },

  createDiagnosis(data) {
    return request("/Diagnoses", jsonRequest("POST", data));
  },

  updateDiagnosis(id, data) {
    return request(`/Diagnoses/${id}`, jsonRequest("PUT", data));
  },

  deleteDiagnosis(id) {
    return request(`/Diagnoses/${id}`, { method: "DELETE" });
  },

  getPrescription(id) {
    return request(`/Prescriptions/${id}`);
  },

  getPrescriptionsByMedicalRecord(medicalRecordId) {
    return request(`/Prescriptions/medicalrecord/${medicalRecordId}`);
  },

  getPrescriptionsByPatient(patientId) {
    return request(`/Prescriptions/patient/${patientId}`);
  },

  createPrescription(data) {
    return request("/Prescriptions", jsonRequest("POST", data));
  },

  addPrescriptionItem(id, data) {
    return request(`/Prescriptions/${id}/items`, jsonRequest("POST", data));
  },

  updatePrescriptionItem(id, itemId, data) {
    return request(
      `/Prescriptions/${id}/items/${itemId}`,
      jsonRequest("PUT", data),
    );
  },

  removePrescriptionItem(id, itemId) {
    return request(`/Prescriptions/${id}/items/${itemId}`, {
      method: "DELETE",
    });
  },

  getPharmacyQueue() {
    return request("/pharmacist/prescriptions");
  },

  // Nhà thuốc quét QR nhận thuốc (HEALHUB-RX:<mã>) hoặc nhập tay mã.
  lookupMedicinePickup(code) {
    return request(`/pharmacist/pickup?code=${encodeURIComponent(code)}`);
  },

  createServiceOrder(data) {
    return request("/service-orders", jsonRequest("POST", data));
  },

  getServiceOrdersByEncounter(encounterId) {
    return request(`/service-orders/encounters/${encounterId}`);
  },

  getServiceOrderQueue(type) {
    const params = new URLSearchParams({ type });
    return request(`/service-orders/queue?${params}`);
  },

  startServiceOrderItem(itemId) {
    return request(`/service-orders/items/${itemId}/start`, { method: "POST" });
  },

  cancelServiceOrderItem(itemId) {
    return request(`/service-orders/items/${itemId}/cancel`, { method: "POST" });
  },

  enterLabOrderResult(itemId, data) {
    return request(`/service-orders/items/${itemId}/lab-result`, jsonRequest("POST", data));
  },

  uploadLabOrderResult(itemId, data) {
    const formData = new FormData();
    for (const key of ["result", "unit", "referenceRange", "conclusion"]) {
      if (data[key]) formData.append(key, data[key]);
    }
    if (data.file) formData.append("file", data.file);
    return request(`/service-orders/items/${itemId}/lab-result/upload`, {
      method: "POST",
      body: formData,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  enterImagingOrderResult(itemId, data) {
    return request(`/service-orders/items/${itemId}/imaging-result`, jsonRequest("POST", data));
  },

  uploadImagingOrderResult(itemId, data) {
    const formData = new FormData();
    for (const key of ["description", "conclusion"]) {
      if (data[key]) formData.append(key, data[key]);
    }
    if (data.file) formData.append("file", data.file);
    return request(`/service-orders/items/${itemId}/imaging-result/upload`, {
      method: "POST",
      body: formData,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  getMedicineBatches(medicineId) {
    const params = medicineId ? `?medicineId=${encodeURIComponent(medicineId)}` : "";
    return request(`/pharmacist/inventory/batches${params}`);
  },

  getFefoBatches(medicineId) {
    return request(`/pharmacist/batches/${medicineId}`);
  },

  createMedicineBatch(data) {
    return request("/pharmacist/inventory/batches", jsonRequest("POST", data));
  },

  adjustMedicineStock(data) {
    return request("/pharmacist/inventory/adjust", jsonRequest("POST", data));
  },

  confirmDispensation(prescriptionId, data) {
    return request(
      `/pharmacist/prescriptions/${prescriptionId}/dispensations`,
      jsonRequest("POST", data),
    );
  },
};

export default medicalModuleService;
