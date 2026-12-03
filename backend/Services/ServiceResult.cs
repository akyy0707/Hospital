namespace backend.Services;

public enum ServiceError
{
    None,
    NotFound,
    Invalid,
    Conflict
}

/// <summary>Kết quả nghiệp vụ kèm loại lỗi để controller chọn mã HTTP.</summary>
public sealed record ServiceResult<T>(ServiceError Error, string? Message, T? Data)
{
    public bool Success => Error == ServiceError.None;

    public static ServiceResult<T> Ok(T data) => new(ServiceError.None, null, data);

    public static ServiceResult<T> NotFound(string message) => new(ServiceError.NotFound, message, default);

    public static ServiceResult<T> Invalid(string message) => new(ServiceError.Invalid, message, default);

    public static ServiceResult<T> Conflict(string message) => new(ServiceError.Conflict, message, default);
}
