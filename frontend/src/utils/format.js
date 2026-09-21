export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("vi-VN") +
    " " +
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  );
}

export function formatMoney(n) {
  if (n == null) return "—";
  return n.toLocaleString("vi-VN") + "đ";
}
