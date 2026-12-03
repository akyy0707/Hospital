import PageTabs from "../../components/PageTabs";
import { PERMISSIONS, hasPermission } from "../../utils/permissions";
import RevenueTab from "./accounting/RevenueTab";
import FinanceSummaryTab from "./accounting/FinanceSummaryTab";
import ExpensesTab from "./accounting/ExpensesTab";

/** Phòng kế toán: thống kê hóa đơn/doanh thu, báo cáo thu-chi, ghi nhận khoản chi. */
export default function AccountingPage() {
  const canReport = hasPermission(PERMISSIONS.REPORTS_FINANCE);
  const canExpense = hasPermission(PERMISSIONS.EXPENSES_MANAGE);

  return (
    <div className="container py-4">
      <h1 className="h3 fw-bold mb-1">Kế toán</h1>
      <p className="text-secondary">Thống kê hóa đơn, doanh thu, các khoản chi và lãi/lỗ theo kỳ.</p>
      <PageTabs
        ariaLabel="Chức năng kế toán"
        tabs={[
          { key: "finance", label: "Thu / chi", visible: canReport, render: () => <FinanceSummaryTab /> },
          { key: "revenue", label: "Hóa đơn và doanh thu", visible: canReport, render: () => <RevenueTab /> },
          { key: "expenses", label: "Khoản chi", visible: canExpense, render: () => <ExpensesTab /> },
        ]}
      />
    </div>
  );
}
