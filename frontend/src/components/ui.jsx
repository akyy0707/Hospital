import React from "react";
import { X, CheckCircle2, AlertTriangle } from "lucide-react";
import { BRAND } from "../theme";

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
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: t.bg, color: t.fg }}
    >
      {children}
    </span>
  );
}

export function Button({ children, variant = "primary", size = "md", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-[15px]" };
  const styleByVariant = {
    primary: { backgroundColor: BRAND.blue, color: "#fff" },
    dark: { backgroundColor: BRAND.navy, color: "#fff" },
    danger: { backgroundColor: BRAND.red, color: "#fff" },
    ghost: { backgroundColor: "transparent", color: BRAND.ink },
    outline: { backgroundColor: "#fff", color: BRAND.blue, border: `1px solid ${BRAND.blue}` },
  };
  return (
    <button
      className={`${base} ${sizes[size]} ${className} ${variant === "ghost" ? "hover:bg-slate-100" : "hover:brightness-95"}`}
      style={styleByVariant[variant]}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, tone = "slate", ...props }) {
  const tones = { slate: "#5b7188", blue: BRAND.blue, red: BRAND.red };
  return (
    <button
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-30"
      style={{ color: tones[tone] }}
      {...props}
    >
      <Icon size={16} />
    </button>
  );
}

export function Field({ label, required, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium" style={{ color: BRAND.ink }}>
        {label} {required && <span style={{ color: BRAND.red }}>*</span>}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-xs" style={{ color: BRAND.sub }}>
          {hint}
        </span>
      )}
    </label>
  );
}

const inputClass = "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-shadow focus:ring-2";
const inputStyle = { borderColor: BRAND.line, "--tw-ring-color": "#cfe0f5" };

export function TextInput(props) {
  return <input className={inputClass} style={inputStyle} {...props} />;
}
export function TextArea(props) {
  return <textarea className={inputClass} style={inputStyle} {...props} />;
}
export function Select(props) {
  return <select className={inputClass} style={inputStyle} {...props} />;
}

export function Modal({ open, onClose, title, icon: Icon, children, footer, wide }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(8,34,56,0.45)" }}
    >
      <div className={`w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]`}>
        <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: BRAND.line }}>
          <div className="flex items-center gap-2.5">
            {Icon && (
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blue }}
              >
                <Icon size={16} />
              </span>
            )}
            <h3 className="text-[15px] font-semibold" style={{ color: BRAND.ink }}>
              {title}
            </h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100" style={{ color: BRAND.sub }}>
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t px-6 py-4" style={{ borderColor: BRAND.line }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div
      className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed py-20 text-center"
      style={{ borderColor: BRAND.line }}
    >
      <span
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
        style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blue }}
      >
        <Icon size={26} />
      </span>
      <p className="mb-1 text-[15px] font-semibold" style={{ color: BRAND.ink }}>
        {title}
      </p>
      {hint && (
        <p className="mb-4 max-w-xs text-sm" style={{ color: BRAND.sub }}>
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
      <p className="mb-1 text-xs font-medium uppercase tracking-wide" style={{ color: BRAND.sub }}>
        {label}
      </p>
      <p className="text-sm leading-relaxed" style={{ color: BRAND.ink }}>
        {value || "—"}
      </p>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div
      className="fixed bottom-6 right-6 z-[100] flex items-center gap-2 rounded-xl px-4 py-3 shadow-xl text-sm font-medium"
      style={{ backgroundColor: isError ? BRAND.red : BRAND.navy, color: "#fff" }}
    >
      {isError ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
      {toast.message}
    </div>
  );
}
