import { Navigate, useLocation } from "react-router-dom";
import { getHomePath, getStoredUser, hasAnyPermission } from "../utils/permissions";

/**
 * Chặn route theo quyền: cần đăng nhập và có ít nhất một quyền trong `permissions`.
 * Không đủ quyền thì chuyển về khu vực làm việc của người dùng (hoặc /dashboard).
 */
export default function RequirePermission({ permissions, children }) {
  const location = useLocation();

  if (!localStorage.getItem("token")) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const user = getStoredUser();
  if (!hasAnyPermission(permissions, user)) {
    const home = getHomePath(user);
    const target = home && home !== location.pathname ? home : "/dashboard";
    return <Navigate to={target} replace />;
  }

  return children;
}
