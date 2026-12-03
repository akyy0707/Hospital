import { ChevronDown } from "lucide-react";
import "./AppSelect.css";

/**
 * Ô chọn dùng chung cho toàn bộ ứng dụng.
 * Giữ <select> gốc (bàn phím, required, bộ chọn trên điện thoại) và chỉ vẽ lại phần khung.
 *
 * Props riêng:
 * - compact: cỡ nhỏ (thay cho form-select-sm)
 * - icon: icon lucide hiển thị bên trái
 * - invalid: viền đỏ + aria-invalid
 * - className: áp cho khung ngoài (dùng cho class bố cục như w-auto)
 * Mọi prop khác (value, onChange, name, id, required, disabled...) chuyển thẳng cho <select>.
 */
export default function AppSelect({
  className = "",
  compact = false,
  icon: Icon,
  invalid = false,
  children,
  ...props
}) {
  const isPlaceholder = props.value === "" || (props.value === undefined && props.defaultValue === "");
  const classes = [
    "app-select",
    compact && "app-select--compact",
    Icon && "app-select--with-icon",
    props.disabled && "is-disabled",
    invalid && "is-invalid",
    isPlaceholder && "is-placeholder",
    className,
  ].filter(Boolean).join(" ");

  return (
    <span className={classes}>
      {Icon && <Icon className="app-select__icon" size={compact ? 14 : 16} aria-hidden="true" />}
      <select className="app-select__control" aria-invalid={invalid || undefined} {...props}>
        {children}
      </select>
      <ChevronDown className="app-select__chevron" size={compact ? 14 : 16} aria-hidden="true" />
    </span>
  );
}
