import {
    CalendarDays,
    ClipboardCheck,
    ClipboardList,
    FileText,
    FlaskConical,
    LayoutDashboard,
    Pill,
    HeartPulse,
    ScanLine,
    UserRound,
    UserRoundCheck,
    Users,
} from "lucide-react";

export const DOCTOR_NAVIGATION = [
    { label: "Tổng quan", path: "/doctor", icon: LayoutDashboard, end: true },
    { label: "Hồ sơ bác sĩ", path: "/doctor/profile", icon: UserRound },
    { label: "Lịch làm việc", path: "/doctor/schedules", icon: CalendarDays },
    { label: "Lịch hẹn", path: "/doctor/appointments", icon: ClipboardList },
    { label: "Lượt khám", path: "/doctor/encounters", icon: ClipboardCheck },
    { label: "Bệnh nhân", path: "/doctor/patients", icon: Users },
    { label: "Quét QR khám", path: "/doctor/scan-qr", icon: ScanLine },
    { label: "Hồ sơ bệnh án", path: "/medical-record", icon: FileText },
    { label: "Danh mục dịch vụ", path: "/services", icon: FlaskConical },
];

export const PHARMACY_NAVIGATION = [
    { label: "Nhà thuốc", path: "/pharmacy", icon: Pill, end: true },
];

export const RECEPTION_NAVIGATION = [
    { label: "Lịch hẹn & check-in", path: "/reception", icon: UserRoundCheck, end: true },
];

export const TECHNICIAN_NAVIGATION = [
    { label: "Hàng đợi cận lâm sàng", path: "/technician", icon: FlaskConical, end: true },
];

export const NURSE_NAVIGATION = [
    { label: "Khu vực điều dưỡng", path: "/nurse", icon: HeartPulse, end: true },
];
