import PageTabs from "../../components/PageTabs";
import { PERMISSIONS, hasPermission } from "../../utils/permissions";
import StaffAccountsTab from "./hr/StaffAccountsTab";
import SalaryProfilesTab from "./hr/SalaryProfilesTab";
import PayrollTab from "./hr/PayrollTab";

/** Phòng nhân sự: tài khoản nhân viên, hồ sơ lương, bảng lương tháng. */
export default function HrPage() {
  const canManageStaff = hasPermission(PERMISSIONS.STAFF_MANAGE);
  const canPayroll = hasPermission(PERMISSIONS.PAYROLL_MANAGE);

  return (
    <div className="container py-4">
      <h1 className="h3 fw-bold mb-1">Nhân sự</h1>
      <p className="text-secondary">Quản lý nhân viên, đổi vai trò và tính lương hằng tháng.</p>
      <PageTabs
        ariaLabel="Chức năng nhân sự"
        tabs={[
          { key: "staff", label: "Nhân viên", visible: canManageStaff, render: () => <StaffAccountsTab /> },
          { key: "salaries", label: "Hồ sơ lương", visible: canPayroll, render: () => <SalaryProfilesTab /> },
          { key: "payroll", label: "Bảng lương", visible: canPayroll, render: () => <PayrollTab /> },
        ]}
      />
    </div>
  );
}
