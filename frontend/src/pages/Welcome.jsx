import { useState } from "react";
// import logo from "../assets/logo.png";

const welcomeData = [
    {
        title: "Chuyên gia Y tế",
        image:
            "https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-medical.jpg&w=3840",
        description:
            "Bệnh viện được xây dựng trên một nền tảng nhân sự vững chắc, với sự kết hợp giữa chuyên môn và quản trị hiện đại",
        links: ["Đào tạo", "Nghiên cứu khoa học", "Tuyển dụng"],
    },
    {
        title: "Người bệnh & Cộng đồng",
        image:
            "https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-patient.jpg&w=3840",
        description:
            "Bệnh viện mang đến giải pháp chăm sóc sức khoẻ tối ưu bằng sự tích hợp giữa điều trị, nghiên cứu và đào tạo.",
        links: ["Đặt lịch khám", "Dịch vụ"],
    },
];

function WelcomeCard({ item }) {
    const [hover, setHover] = useState(false);

    return (
        <div className="col-12 col-md-6 p-0 position-relative">

            <img
                src={item.image}
                alt={item.title}
                className="w-100 vh-100"
                style={{ objectFit: "cover" }}
            />

            <div
                className="position-absolute bottom-0 start-0 w-100 text-center px-4 pb-5"
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                style={{
                    transition: "all 0.3s ease",
                    transform: hover ? "translateY(-10px)" : "translateY(0)",
                }}
            >

                <h1
                    className={`fw-bold fs-2 mb-4 ${hover ? "text-primary" : "text-dark"
                        }`}
                    style={{
                        transition: "all 0.3s ease",
                    }}
                >
                    {item.title}
                </h1>

                <p
                    className="fs-5 mb-4 mx-auto"
                    style={{
                        maxWidth: "650px",
                        transition: "all 0.3s ease",
                        fontWeight: hover ? "500" : "400",
                    }}
                >
                    {item.description}
                </p>

                <div className="d-flex justify-content-center flex-wrap gap-4 mb-4">
                    {item.links.map((link) => (
                        <a
                            key={link}
                            href="#"
                            className={`text-decoration-none border-bottom pb-2 ${hover ? "text-primary fw-bold" : "text-dark"
                                }`}
                        >
                            {link}
                        </a>
                    ))}
                </div>

                <button
                    className={`btn fw-semibold px-5 py-3 rounded-3 ${hover
                        ? "btn-primary text-white shadow-lg"
                        : "btn-light text-primary shadow-sm"
                        }`}
                >
                    Truy cập
                </button>

            </div>
        </div>
    );
}

export default function Welcome() {
    return (
        <main className="container-fluid p-0">

            {/* Thanh màu phía trên */}
            <div
                className="bg-primary"
                style={{ height: "6px" }}
            ></div>

            {/* Logo */}
            {/* <div
                className="position-absolute top-0 start-50 translate-middle-x bg-white rounded-bottom-4 shadow-sm px-5 py-3"
                style={{
                    width: "360px",
                    height: "95px",
                    zIndex: 10,
                }}
            >
                <img
                    src={logo}
                    alt="Bệnh viện Đại học Y Dược"
                    className="w-100 h-100"
                    style={{ objectFit: "contain" }}
                />
            </div> */}

            {/* Hai cột */}
            <div className="row g-0">
                {welcomeData.map((item) => (
                    <WelcomeCard
                        key={item.title}
                        item={item}
                    />
                ))}
            </div>

        </main>
    );
}