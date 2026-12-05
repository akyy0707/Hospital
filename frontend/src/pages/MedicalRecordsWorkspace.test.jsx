import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const { medicalModuleMock } = vi.hoisted(() => ({
  medicalModuleMock: {
    getMedicines: vi.fn(),
    getMedicalRecordsByPatient: vi.fn(),
    getMedicalRecordsByDoctor: vi.fn(),
    getMedicalRecord: vi.fn(),
    searchMedicalRecordLookup: vi.fn(),
  },
}));

vi.mock("../services/medicalModuleService", () => ({
  default: medicalModuleMock,
}));

vi.mock("./PatientMedicalHistory", () => ({ default: () => null }));
vi.mock("./MedicalRecord", () => ({
  default: () => null,
  NewRecordModal: () => null,
}));
vi.mock("./PrescriptionForm", () => ({ default: () => null }));
vi.mock("./PrescriptionDetail", () => ({ default: () => null }));

import MedicalRecordsWorkspace from "./MedicalRecordsWorkspace";

const recordSummary = {
  medicalRecordId: 5,
  appointmentId: 8,
  patientId: 12,
  patientName: "Nguyen Van An",
  doctorId: 20,
  doctorName: "Tran Thi Binh",
  visitDate: "2026-01-01",
};

function renderWorkspace(path = "/medical-record") {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/medical-record" element={<MedicalRecordsWorkspace />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  );
}

describe("MedicalRecordsWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    medicalModuleMock.getMedicines.mockResolvedValue([]);
    medicalModuleMock.getMedicalRecordsByPatient.mockResolvedValue([recordSummary]);
    medicalModuleMock.getMedicalRecordsByDoctor.mockResolvedValue([recordSummary]);
    medicalModuleMock.getMedicalRecord.mockResolvedValue(recordSummary);
    medicalModuleMock.searchMedicalRecordLookup.mockResolvedValue([
      { id: 12, fullName: "Nguyen Van An" },
    ]);
  });

  it("does not repeat history requests when the selected record updates the URL", async () => {
    renderWorkspace("/medical-record?patientId=12&appointmentId=8&name=Nguyen%20Van%20An");

    await waitFor(() => {
      expect(medicalModuleMock.getMedicalRecord).toHaveBeenCalledWith(5);
    });
    await new Promise((resolve) => window.setTimeout(resolve, 350));

    expect(medicalModuleMock.getMedicalRecordsByPatient).toHaveBeenCalledTimes(1);
    expect(medicalModuleMock.getMedicalRecord).toHaveBeenCalledTimes(1);
  });

  it("searches by typed name and loads history for the selected match", async () => {
    const user = userEvent.setup();
    renderWorkspace();

    const nameInput = screen.getByRole("searchbox", { name: /Tên bệnh nhân/ });
    await user.type(nameInput, "Nguyen");

    const match = await screen.findByRole("option", { name: "Nguyen Van An" });
    expect(medicalModuleMock.searchMedicalRecordLookup).toHaveBeenCalledWith("patient", "Nguyen");

    await user.click(match);
    fireEvent.click(screen.getByRole("button", { name: "Tìm bệnh án" }));

    await waitFor(() => {
      expect(medicalModuleMock.getMedicalRecordsByPatient).toHaveBeenCalledWith(12);
    });
  });
});
