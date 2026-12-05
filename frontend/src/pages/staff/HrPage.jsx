import PageTabs from "../../components/PageTabs";
import { PERMISSIONS, hasPermission } from "../../utils/permissions";
import StaffAccountsTab from "./hr/StaffAccountsTab";
import SalaryProfilesTab from "./hr/SalaryProfilesTab";
import PayrollTab from "./hr/PayrollTab";
import StaffSchedulesPage from "./StaffSchedulesPage";
import DoctorSchedules from "../schedules/DoctorSchedules";

/** Phòng nhân sự: tài khoản, lịch làm việc và bảng lương nhân viên. */
export default function HrPage() {
  const canManageStaff = hasPermission(PERMISSIONS.STAFF_MANAGE);
  const canPayroll = hasPermission(PERMISSIONS.PAYROLL_MANAGE);
  const canManageSchedules = hasPermission(PERMISSIONS.STAFF_SCHEDULES_MANAGE);
  const canManageDoctorSchedules = hasPermission(PERMISSIONS.DOCTOR_SCHEDULES_MANAGE);

  return (
    <div className="container py-4">
      <h1 className="h3 fw-bold mb-1">Nhân sự</h1>
      <p className="text-secondary">Quản lý nhân viên, duyệt lịch làm việc, phân công ca trực và tính lương.</p>
      <PageTabs
        ariaLabel="Chức năng nhân sự"
        tabs={[
          { key: "staff", label: "Nhân viên", visible: canManageStaff, render: () => <StaffAccountsTab /> },
          { key: "doctor-schedules", label: "Lịch bác sĩ", visible: canManageDoctorSchedules, render: () => <DoctorSchedules /> },
          { key: "schedules", label: "Lịch trực", visible: canManageSchedules, render: () => <StaffSchedulesPage /> },
          { key: "salaries", label: "Hồ sơ lương", visible: canPayroll, render: () => <SalaryProfilesTab /> },
          { key: "payroll", label: "Bảng lương", visible: canPayroll, render: () => <PayrollTab /> },
        ]}
      />
    </div>
  );
}
