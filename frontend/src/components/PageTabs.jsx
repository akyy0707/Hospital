import { useSearchParams } from "react-router-dom";

/**
 * Thanh tab đơn giản, giữ tab đang mở trên URL (?tab=) để tải lại trang vẫn đúng tab.
 * tabs: [{ key, label, visible?: boolean, render: () => ReactNode }]
 */
export default function PageTabs({ tabs, ariaLabel }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const visible = tabs.filter((tab) => tab.visible !== false);
  if (visible.length === 0) return null;

  const requested = searchParams.get("tab");
  const active = visible.find((tab) => tab.key === requested) || visible[0];

  const open = (key) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", key);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      {visible.length > 1 && (
        <ul className="nav nav-tabs mb-4" role="tablist" aria-label={ariaLabel}>
          {visible.map((tab) => (
            <li className="nav-item" key={tab.key} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={tab.key === active.key}
                className={`nav-link ${tab.key === active.key ? "active" : ""}`}
                onClick={() => open(tab.key)}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div role="tabpanel">{active.render()}</div>
    </>
  );
}
