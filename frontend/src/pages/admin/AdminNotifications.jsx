import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  FileText,
  Send,
  UserRound,
} from "lucide-react";
import adminService from "../../services/adminService";
import notificationService from "../../services/notificationService";
import "../../styles/admin/admin-notifications.css";
import AppSelect from "../../components/AppSelect";

const notificationTypes = [
  ["GENERAL", "Thông báo chung"],
  ["APPOINTMENT", "Lịch hẹn"],
  ["BILLING", "Viện phí"],
  ["PRESCRIPTION", "Đơn thuốc"],
  ["SYSTEM", "Hệ thống"],
];

function getRoleName(role) {
  const names = {
    ADMIN: "Quản trị viên",
    DOCTOR: "Bác sĩ",
    PATIENT: "Bệnh nhân",
    PHARMACIST: "Dược sĩ",
    CASHIER: "Thu ngân",
    RECEPTIONIST: "Lễ tân",
    NURSE: "Điều dưỡng",
    TECHNICIAN: "Kỹ thuật viên",
    ACCOUNTANT: "Kế toán trưởng",
    HR_MANAGER: "Trưởng phòng nhân sự",
  };
  const normalizedRole = (role || "").toString().toUpperCase();
  return names[normalizedRole] || role || "Người dùng";
}

export default function AdminNotifications() {
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("GENERAL");
  const [referenceId, setReferenceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedUser = useMemo(
    () => users.find((user) => String(user.userId) === userId),
    [users, userId],
  );

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminService.getUsers();
      const userRows = Array.isArray(data) ? data : data?.items ?? [];
      setUsers(userRows);
      setUserId((current) => current || String(userRows[0]?.userId ?? ""));
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Không thể tải danh sách người dùng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load selectable recipients from the admin user directory.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers();
  }, [loadUsers]);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    setNotice("");
    try {
      await notificationService.create({
        userId: Number(userId),
        title: title.trim(),
        message: message.trim(),
        type,
        referenceId: referenceId ? Number(referenceId) : null,
      });
      setTitle("");
      setMessage("");
      setReferenceId("");
      setNotice("Thông báo đã được gửi đến người dùng.");
    } catch (sendError) {
      setError(sendError.response?.data?.message || "Không thể gửi thông báo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="admin-notifications">
      <header className="notification-page-heading">
        <div>
          <span className="notification-page-eyebrow">TRUNG TÂM LIÊN LẠC</span>
          <h1>Tạo thông báo</h1>
          <p>Soạn và gửi thông tin quan trọng đến đúng người dùng.</p>
        </div>
        <span className="notification-heading-icon" aria-hidden="true"><Bell size={24} /></span>
      </header>

      {error && <div className="notification-alert notification-alert--error" role="alert">{error}</div>}
      {notice && (
        <div className="notification-alert notification-alert--success" role="status">
          <CheckCircle2 size={18} /> {notice}
        </div>
      )}

      <div className="notification-composer">
        <form className="notification-form" onSubmit={submit}>
          <div className="notification-form-heading">
            <span className="notification-form-icon"><Send size={19} /></span>
            <div>
              <h2>Soạn thông báo mới</h2>
              <p>Các trường có dấu <span aria-hidden="true">*</span> là bắt buộc.</p>
            </div>
          </div>

          <div className="notification-form-fields">
            <div className="notification-field">
              <label htmlFor="notification-recipient">Người nhận <span>*</span></label>
              <AppSelect
                  icon={UserRound}
                  id="notification-recipient"
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                  disabled={loading || users.length === 0}
                  required
                >
                  {users.length === 0 && <option value="">Chưa có người dùng</option>}
                  {users.map((user) => {
                    const role = Array.isArray(user.roles) ? user.roles[0] : user.roles;
                    return (
                      <option key={user.userId} value={user.userId}>
                        {user.fullName} · {getRoleName(role)}
                      </option>
                    );
                  })}
              </AppSelect>
              <small>{loading ? "Đang tải danh sách..." : `${users.length} tài khoản có thể nhận thông báo`}</small>
            </div>

            <div className="notification-field">
              <label htmlFor="notification-type">Loại thông báo <span>*</span></label>
              <AppSelect
                id="notification-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
                required
              >
                {notificationTypes.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </AppSelect>
            </div>

            <div className="notification-field">
              <label htmlFor="notification-title">Tiêu đề <span>*</span></label>
              <input
                id="notification-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                placeholder="Ví dụ: Nhắc lịch khám ngày mai"
                required
              />
              <small className="notification-character-count">{title.length}/200</small>
            </div>

            <div className="notification-field">
              <label htmlFor="notification-message">Nội dung <span>*</span></label>
              <textarea
                id="notification-message"
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={1000}
                placeholder="Nhập nội dung rõ ràng để người nhận dễ theo dõi..."
                required
              />
              <small className="notification-character-count">{message.length}/1000</small>
            </div>

            <div className="notification-field">
              <label htmlFor="notification-reference">Mã tham chiếu <span className="optional-label">Không bắt buộc</span></label>
              <div className="notification-input-icon">
                <FileText size={17} aria-hidden="true" />
                <input
                  id="notification-reference"
                  type="number"
                  min="1"
                  value={referenceId}
                  onChange={(event) => setReferenceId(event.target.value)}
                  placeholder="Mã lịch hẹn, hóa đơn..."
                />
              </div>
              <small>Dùng để liên kết thông báo với một hồ sơ cụ thể.</small>
            </div>
          </div>

          <div className="notification-form-footer">
            <span>{selectedUser ? `Gửi đến ${selectedUser.fullName}` : "Chưa chọn người nhận"}</span>
            <button type="submit" disabled={sending || loading || !userId}>
              <Send size={16} />
              {sending ? "Đang gửi..." : "Gửi thông báo"}
            </button>
          </div>
        </form>

        <aside className="notification-preview">
          <div className="notification-preview-card">
            <span className="notification-preview-label">XEM TRƯỚC</span>
            <div className="notification-preview-top">
              <span><Bell size={17} /></span>
              <small>{notificationTypes.find(([value]) => value === type)?.[1]}</small>
            </div>
            <h3>{title.trim() || "Tiêu đề thông báo"}</h3>
            <p>{message.trim() || "Nội dung thông báo sẽ hiển thị tại đây sau khi bạn bắt đầu nhập."}</p>
            {referenceId && <small className="notification-preview-reference">Mã tham chiếu: {referenceId}</small>}
            <div className="notification-preview-recipient">
              <span className="notification-recipient-avatar">
                {selectedUser?.fullName?.trim()?.charAt(0)?.toUpperCase() || "?"}
              </span>
              <span>
                <strong>{selectedUser?.fullName || "Người nhận"}</strong>
                <small>{selectedUser ? getRoleName(Array.isArray(selectedUser.roles) ? selectedUser.roles[0] : selectedUser.roles) : "Chưa chọn tài khoản"}</small>
              </span>
            </div>
          </div>
          <div className="notification-preview-tip">
            <strong>Mẹo nhỏ</strong>
            <p>Tiêu đề ngắn gọn và nội dung cụ thể giúp người nhận nắm bắt thông tin nhanh hơn.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
