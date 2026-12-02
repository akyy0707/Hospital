import {
    Activity,
    Stethoscope,
    Users,
    UserCheck,
} from "lucide-react";

import StatCard from "./StatCard";

function StatsGrid({ stats }) {
    const defaultStats = [
        {
            title: "Tổng bệnh nhân",
            value: stats?.totalPatients ?? "0",
            description: "Tổng số bệnh nhân",
            icon: (
                <Activity
                    size={24}
                    className="text-primary"
                />
            ),
            lightBackground: "bg-primary bg-opacity-10",
        },
        {
            title: "Tổng bác sĩ",
            value: stats?.totalDoctors ?? "0",
            description: "Tổng số bác sĩ",
            icon: (
                <Stethoscope
                    size={24}
                    className="text-success"
                />
            ),
            lightBackground: "bg-success bg-opacity-10",
        },
        {
            title: "Tổng người dùng",
            value: stats?.totalUsers ?? "0",
            description: "Tổng số tài khoản",
            icon: (
                <Users
                    size={24}
                    className="text-info"
                />
            ),
            lightBackground: "bg-info bg-opacity-10",
        },
        {
            title: "Người dùng hoạt động",
            value: stats?.activeUsers ?? "0",
            description: "Tài khoản đang hoạt động",
            icon: (
                <UserCheck
                    size={24}
                    className="text-danger"
                />
            ),
            lightBackground: "bg-danger bg-opacity-10",
        },
    ];

    return (
        <div className="row g-4 mb-5">
            {defaultStats.map((stat) => (
                <StatCard
                    key={stat.title}
                    {...stat}
                />
            ))}
        </div>
    );
}

export default StatsGrid;