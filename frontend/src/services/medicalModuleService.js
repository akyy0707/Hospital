const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5139/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new Error(
      typeof data === "string"
        ? data
        : data?.message || data?.title || "Có lỗi xảy ra khi gọi API.",
    );
  }

  return data || null;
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

  enterImagingOrderResult(itemId, data) {
    return request(`/service-orders/items/${itemId}/imaging-result`, jsonRequest("POST", data));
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
