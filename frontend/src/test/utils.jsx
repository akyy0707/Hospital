import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

/** Lưu phiên đăng nhập giả vào localStorage giống trang Login. */
export function signIn({ role = "PATIENT", permissions, ...rest } = {}) {
  localStorage.setItem("token", "test-token");
  localStorage.setItem("user", JSON.stringify({
    userId: 1,
    username: "tester",
    fullName: "Người kiểm thử",
    role,
    ...(permissions ? { permissions } : {}),
    ...rest,
  }));
}

/** Hiển thị đường dẫn hiện tại để kiểm tra chuyển hướng. */
export function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

/** Render trong router: `ui` ở `path`, mọi đường dẫn khác chỉ hiện LocationProbe. */
export function renderWithRouter(ui, { route = "/", path = "/" } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path={path} element={<>{ui}<LocationProbe /></>} />
        {path !== "*" && <Route path="*" element={<LocationProbe />} />}
      </Routes>
    </MemoryRouter>,
  );
}
