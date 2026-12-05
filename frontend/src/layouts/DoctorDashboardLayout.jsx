import StaffDashboardLayout from "./StaffDashboardLayout";
import { DOCTOR_NAVIGATION } from "./staffWorkspaceNavigation";

export default function DoctorDashboardLayout({ children }) {
    return (
        <StaffDashboardLayout
            roleLabel="CỔNG BÁC SĨ"
            workspaceTitle="Chăm sóc bệnh nhân"
            workspaceDescription="Quản lý công việc và lịch khám của bạn."
            navigation={DOCTOR_NAVIGATION}
        >
            {children}
        </StaffDashboardLayout>
    );
}