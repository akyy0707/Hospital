import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route, MemoryRouter } from "react-router-dom";
import { UserRound } from "lucide-react";
import AppSelect from "./AppSelect";
import Pagination from "./Pagination";
import { Badge, Button, EmptyState, Field, InfoBlock, Modal, Select, TextInput, Toast } from "./ui";
import RequirePermission from "./RequirePermission";
import PageTabs from "./PageTabs";
import PaymentCodeScanner from "./billing/PaymentCodeScanner";
import { LocationProbe, signIn } from "../test/utils";

describe("AppSelect", () => {
  const renderSelect = (props = {}) => render(
    <AppSelect aria-label="Khoa" value="" onChange={() => {}} {...props}>
      <option value="">-- Chọn --</option>
      <option value="1">Tim mạch</option>
    </AppSelect>,
  );

  it("giữ select gốc và chuyển tiếp props", () => {
    renderSelect({ name: "department", required: true });
    const select = screen.getByRole("combobox", { name: "Khoa" });
    expect(select).toHaveAttribute("name", "department");
    expect(select).toBeRequired();
  });

  it("đánh dấu chữ mờ khi chưa chọn", () => {
    const { container } = renderSelect();
    expect(container.firstChild).toHaveClass("app-select", "is-placeholder");
  });

  it("gọi onChange khi chọn", async () => {
    const onChange = vi.fn();
    renderSelect({ onChange });
    await userEvent.selectOptions(screen.getByRole("combobox"), "1");
    expect(onChange).toHaveBeenCalled();
  });

  it("trạng thái lỗi, compact, disabled và icon", () => {
    const { container } = renderSelect({ invalid: true, compact: true, disabled: true, icon: UserRound, value: "1" });
    expect(container.firstChild).toHaveClass("is-invalid", "app-select--compact", "is-disabled", "app-select--with-icon");
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("className áp cho khung ngoài", () => {
    const { container } = renderSelect({ className: "w-auto" });
    expect(container.firstChild).toHaveClass("w-auto");
  });
});

describe("Pagination", () => {
  it("uses the current page and page size to navigate and update the range", async () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        totalItems={21}
        page={2}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        label="người dùng"
      />,
    );

    expect(screen.getByText("11–20 / 21")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sau" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    await userEvent.selectOptions(screen.getByLabelText("Dòng/trang"), "25");
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});

describe("bộ component ui", () => {
  it("Button mặc định type=button để không vô tình submit form", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(<form onSubmit={onSubmit}><Button>Bấm</Button></form>);
    fireEvent.click(screen.getByRole("button", { name: "Bấm" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("Button type=submit vẫn submit", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(<form onSubmit={onSubmit}><Button type="submit">Lưu</Button></form>);
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("Field gắn nhãn với ô nhập và hiện dấu bắt buộc", () => {
    render(<Field label="Họ tên" required hint="Như trên CCCD"><TextInput /></Field>);
    expect(screen.getByLabelText(/Họ tên/)).toBeInTheDocument();
    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.getByText("Như trên CCCD")).toBeInTheDocument();
  });

  it("Select của bộ ui dùng AppSelect", () => {
    const { container } = render(<Select aria-label="x" value="a" onChange={() => {}}><option value="a">A</option></Select>);
    expect(container.firstChild).toHaveClass("app-select", "ui-select");
  });

  it("Modal ẩn khi đóng và gọi onClose bằng nút Đóng", () => {
    const onClose = vi.fn();
    const { rerender } = render(<Modal open={false} title="Tạo bệnh án" onClose={onClose}>Nội dung</Modal>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Modal open title="Tạo bệnh án" onClose={onClose} footer={<span>Chân</span>}>Nội dung</Modal>);
    expect(screen.getByRole("dialog", { name: "Tạo bệnh án" })).toBeInTheDocument();
    expect(screen.getByText("Chân")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("EmptyState hiển thị được cả khi không có icon", () => {
    render(<EmptyState title="Chưa có dữ liệu" hint="Thêm mới" action={<button type="button">Tạo</button>} />);
    expect(screen.getByText("Chưa có dữ liệu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo" })).toBeInTheDocument();
  });

  it("InfoBlock hiện gạch ngang khi trống", () => {
    render(<InfoBlock label="Ghi chú" value="" />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("Badge và Toast", () => {
    const { rerender } = render(<Badge tone="red">Hủy</Badge>);
    expect(screen.getByText("Hủy")).toHaveClass("ui-badge");
    rerender(<Toast toast={{ type: "error", message: "Lỗi lưu" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Lỗi lưu");
    rerender(<Toast toast={null} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("RequirePermission", () => {
  const renderGuarded = (permissions, route = "/hr") => render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/hr" element={<RequirePermission permissions={permissions}><p>Trang nhân sự</p></RequirePermission>} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );

  it("chưa đăng nhập thì chuyển tới /login", () => {
    renderGuarded(["staff.manage"]);
    expect(screen.getByTestId("location")).toHaveTextContent("/login");
  });

  it("đủ quyền thì hiển thị trang", () => {
    signIn({ role: "HR_MANAGER" });
    renderGuarded(["staff.manage", "payroll.manage"]);
    expect(screen.getByText("Trang nhân sự")).toBeInTheDocument();
  });

  it("không đủ quyền thì về khu vực làm việc của mình", () => {
    signIn({ role: "CASHIER" });
    renderGuarded(["staff.manage"]);
    expect(screen.getByTestId("location")).toHaveTextContent("/cashier");
  });

  it("bệnh nhân không có khu vực làm việc thì về /dashboard", () => {
    signIn({ role: "PATIENT" });
    renderGuarded(["payroll.manage"]);
    expect(screen.getByTestId("location")).toHaveTextContent("/dashboard");
  });

  it("vai trò tự tạo dùng đúng danh sách quyền đã lưu", () => {
    signIn({ role: "PAYROLL_CLERK", permissions: ["payroll.manage"] });
    renderGuarded(["staff.manage", "payroll.manage"]);
    expect(screen.getByText("Trang nhân sự")).toBeInTheDocument();
  });
});

describe("PageTabs", () => {
  const tabs = [
    { key: "a", label: "Tab A", render: () => <p>Nội dung A</p> },
    { key: "b", label: "Tab B", render: () => <p>Nội dung B</p> },
    { key: "c", label: "Tab C", visible: false, render: () => <p>Nội dung C</p> },
  ];
  const renderTabs = (route = "/page", list = tabs) => render(
    <MemoryRouter initialEntries={[route]}>
      <Routes><Route path="/page" element={<><PageTabs tabs={list} ariaLabel="Thử" /><LocationProbe /></>} /></Routes>
    </MemoryRouter>,
  );

  it("mở tab đầu tiên và ẩn tab không có quyền", () => {
    renderTabs();
    expect(screen.getByText("Nội dung A")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Tab C" })).not.toBeInTheDocument();
  });

  it("chuyển tab và ghi lên URL", async () => {
    renderTabs();
    await userEvent.click(screen.getByRole("tab", { name: "Tab B" }));
    expect(screen.getByText("Nội dung B")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("?tab=b");
  });

  it("mở đúng tab theo URL khi tải lại", () => {
    renderTabs("/page?tab=b");
    expect(screen.getByRole("tab", { name: "Tab B" })).toHaveAttribute("aria-selected", "true");
  });

  it("chỉ một tab thì không vẽ thanh tab; không tab nào thì không vẽ gì", () => {
    const { unmount } = renderTabs("/page", [tabs[0]]);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByText("Nội dung A")).toBeInTheDocument();
    unmount();
    renderTabs("/page", [tabs[2]]);
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });
});

describe("PaymentCodeScanner (nhập tay)", () => {
  it("gửi mã đã chuyển chữ hoa", async () => {
    const onSubmit = vi.fn();
    render(<PaymentCodeScanner onSubmit={onSubmit} label="Mã nhận thuốc" readerId="rx" />);
    await userEvent.type(screen.getByLabelText("Mã nhận thuốc"), "k7m2q9x4pa");
    await userEvent.click(screen.getByRole("button", { name: /Tra cứu/ }));
    expect(onSubmit).toHaveBeenCalledWith("K7M2Q9X4PA");
  });

  it("chưa nhập mã thì không bấm tra cứu được", () => {
    render(<PaymentCodeScanner onSubmit={() => {}} />);
    expect(screen.getByRole("button", { name: /Tra cứu/ })).toBeDisabled();
  });
});
