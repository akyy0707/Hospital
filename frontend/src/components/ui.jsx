import { X, CheckCircle2, AlertTriangle } from "lucide-react";
import { BRAND } from "../theme";
import AppSelect from "./AppSelect";
import "./ui.css";

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: { bg: "#eef2f6", fg: "#48586b" },
    blue: { bg: BRAND.blueSoft, fg: BRAND.blue },
    teal: { bg: BRAND.tealSoft, fg: BRAND.teal },
    amber: { bg: BRAND.amberSoft, fg: BRAND.amber },
    red: { bg: BRAND.redSoft, fg: BRAND.red },
  };
  const t = tones[tone] || tones.slate;
  return (
    <span className="ui-badge" style={{ backgroundColor: t.bg, color: t.fg }}>
      {children}
    </span>
  );
}

export function Button({ children, variant = "primary", size = "md", className = "", type = "button", ...props }) {
  const styleByVariant = {
    primary: { backgroundColor: BRAND.blue, color: "#fff" },
    dark: { backgroundColor: BRAND.navy, color: "#fff" },
    danger: { backgroundColor: BRAND.red, color: "#fff" },
    ghost: { backgroundColor: "#fff", color: BRAND.ink },
    outline: { backgroundColor: "#fff", color: BRAND.blue, borderColor: BRAND.blue },
    dangerOutline: { backgroundColor: "#fff", color: BRAND.red, borderColor: BRAND.red },
  };
  const kind = variant === "ghost" ? "ghost" : variant === "outline" || variant === "dangerOutline" ? "outline" : "solid";
  return (
    <button
      type={type}
      className={`ui-btn ui-btn--${size} ui-btn--${kind} ${className}`.trim()}
      style={styleByVariant[variant] || styleByVariant.primary}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, tone = "slate", type = "button", ...props }) {
  const tones = { slate: "#5b7188", blue: BRAND.blue, red: BRAND.red };
  return (
    <button type={type} className="ui-icon-btn" style={{ color: tones[tone] }} {...props}>
      <Icon size={16} />
    </button>
  );
}

export function Field({ label, required, children, hint }) {
  return (
    <label className="ui-field">
      <span className="ui-field__label" style={{ color: BRAND.ink }}>
        {label} {required && <span style={{ color: BRAND.red }}>*</span>}
      </span>
      {children}
      {hint && (
        <span className="ui-field__hint" style={{ color: BRAND.sub }}>
          {hint}
        </span>
      )}
    </label>
  );
}

export function TextInput({ className = "", ...props }) {
  return <input className={`ui-input ${className}`.trim()} {...props} />;
}
export function TextArea({ className = "", ...props }) {
  return <textarea className={`ui-input ${className}`.trim()} {...props} />;
}
export function Select({ className = "", ...props }) {
  return <AppSelect className={`ui-select ${className}`.trim()} {...props} />;
}

export function Modal({ open, onClose, title, icon: Icon, children, footer, wide }) {
  if (!open) return null;
  return (
    <div className="ui-modal-backdrop">
      <div className={`ui-modal ${wide ? "ui-modal--wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="ui-modal__header">
          <div className="ui-modal__title-group">
            {Icon && (
              <span className="ui-modal__icon" style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blue }}>
                <Icon size={16} />
              </span>
            )}
            <h3 className="ui-modal__title" style={{ color: BRAND.ink }}>
              {title}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="ui-modal__close" style={{ color: BRAND.sub }} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <div className="ui-modal__body">{children}</div>
        {footer && <div className="ui-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="ui-empty" style={{ borderColor: BRAND.line }}>
      {Icon && (
        <span className="ui-empty__icon" style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blue }}>
          <Icon size={26} />
        </span>
      )}
      <p className="ui-empty__title" style={{ color: BRAND.ink }}>
        {title}
      </p>
      {hint && (
        <p className="ui-empty__hint" style={{ color: BRAND.sub }}>
          {hint}
        </p>
      )}
      {action}
    </div>
  );
}

export function InfoBlock({ label, value }) {
  return (
    <div>
      <p className="ui-info__label" style={{ color: BRAND.sub }}>
        {label}
      </p>
      <p className="ui-info__value" style={{ color: BRAND.ink }}>
        {value || "—"}
      </p>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div className="ui-toast" role="status" style={{ backgroundColor: isError ? BRAND.red : BRAND.navy }}>
      {isError ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
      {toast.message}
    </div>
  );
}
