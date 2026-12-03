import api from "./api";

/** API cho trưởng phòng: kế toán (báo cáo doanh thu) và nhân sự (tài khoản nhân viên). */
const departmentHeadService = {
  getRevenueReport: async (from, to) =>
    (await api.get("/reports/revenue", { params: { from, to } })).data,

  getStaff: async () => (await api.get("/hr/staff")).data,
  createStaff: async (data) => (await api.post("/hr/staff", data)).data,
  setStaffStatus: async (userId, isActive) =>
    (await api.put(`/hr/staff/${userId}/status`, { isActive })).data,
  changeStaffRole: async (userId, role) =>
    (await api.put(`/hr/staff/${userId}/role`, { role })).data,
};

export default departmentHeadService;
