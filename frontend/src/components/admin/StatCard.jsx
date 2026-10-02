import "../../styles/admin/stat-card.css";

function StatCard({
    title,
    value,
    description,
    icon,
    lightBackground,
}) {
    return (
        <div className="col-12 col-sm-6 col-xl-3">
            <div className="card border-0 modern-shadow rounded-4 h-100">
                <div className="card-body p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                        <div
                            className={`icon-box ${lightBackground}`}
                        >
                            {icon}
                        </div>
                    </div>

                    <div>
                        <h3 className="fw-bold fs-2 mb-1 text-dark">
                            {value}
                        </h3>

                        <p className="text-muted fw-medium mb-1 fs-6">
                            {title}
                        </p>

                        <small className="text-secondary">
                            {description}
                        </small>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default StatCard;