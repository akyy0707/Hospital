import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import AdminDashboard from "./AdminDashboard";
import adminService from "../../services/adminService";

vi.mock("../../services/adminService", () => ({
    default: {
        getDashboardStats: vi.fn(),
    },
}));

describe("AdminDashboard", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    it("hiện chỉ số từ API và các lối tắt phù hợp với quyền", async () => {
        localStorage.setItem("user", JSON.stringify({
            fullName: "Nguyễn An",
            permissions: ["users.manage", "catalog.manage"],
        }));
        adminService.getDashboardStats.mockResolvedValue({
            totalPatients: 1240,
            totalDoctors: 42,
            totalUsers: 1500,
            activeUsers: 1350,
            inactiveUsers: 150,
        });

        render(<MemoryRouter><AdminDashboard /></MemoryRouter>);

        expect(await screen.findByText("1.240")).toBeInTheDocument();
        expect(screen.getByText("Xin chào, Nguyễn An")).toBeInTheDocument();
        expect(screen.getByText("90%")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Người dùng/ })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Danh mục bác sĩ/ })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Tài chính/ })).not.toBeInTheDocument();
        expect(screen.queryByText("Bệnh nhân mới tiếp nhận")).not.toBeInTheDocument();
    });

    it("không gọi API chỉ số nếu người dùng không có quyền xem tài khoản", async () => {
        localStorage.setItem("user", JSON.stringify({
            permissions: ["catalog.manage"],
        }));

        render(<MemoryRouter><AdminDashboard /></MemoryRouter>);

        expect(await screen.findByText("Bạn có thể truy cập các chức năng được phân quyền bên dưới.")).toBeInTheDocument();
        await waitFor(() => expect(adminService.getDashboardStats).not.toHaveBeenCalled());
        expect(screen.getByRole("button", { name: /Danh mục bác sĩ/ })).toBeInTheDocument();
        expect(screen.queryByText("Chỉ số hệ thống")).toBeInTheDocument();
    });

    it("cho phép thử tải lại khi API tổng quan lỗi", async () => {
        localStorage.setItem("user", JSON.stringify({ permissions: ["users.manage"] }));
        adminService.getDashboardStats.mockRejectedValueOnce(new Error("Lỗi kết nối"));
        adminService.getDashboardStats.mockResolvedValueOnce({
            totalPatients: 0,
            totalDoctors: 0,
            totalUsers: 0,
            activeUsers: 0,
            inactiveUsers: 0,
        });

        render(<MemoryRouter><AdminDashboard /></MemoryRouter>);

        expect(await screen.findByRole("alert")).toHaveTextContent("Lỗi kết nối");
        expect(screen.getAllByText("—")).toHaveLength(4);
        await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
        await waitFor(() => expect(adminService.getDashboardStats).toHaveBeenCalledTimes(2));
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});
