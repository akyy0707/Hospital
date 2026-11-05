import {
    Activity,
    Stethoscope,
    Bed,
    HeartPulse,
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
            title: "Bác sĩ đang trực",
            value: stats?.activeDoctors ?? "0",
            description: "Bác sĩ đang hoạt động",
            icon: (
                <Stethoscope
                    size={24}
                    className="text-success"
                />
            ),
            lightBackground: "bg-success bg-opacity-10",
        },
        {
            title: "Số giường trống",
            value: stats?.availableBeds ?? "0",
            description: "Giường hiện còn trống",
            icon: (
                <Bed
                    size={24}
                    className="text-info"
                />
            ),
            lightBackground: "bg-info bg-opacity-10",
        },
        {
            title: "Ca phẫu thuật",
            value: stats?.todaySurgeries ?? "0",
            description: "Trong ngày hôm nay",
            icon: (
                <HeartPulse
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