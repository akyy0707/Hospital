using backend.Data;
using backend.DTOs.Doctors;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DoctorService : IDoctorService
{
    private readonly HospitalDbContext _context;

    public DoctorService(HospitalDbContext context)
    {
        _context = context;
    }

    // =========================================================
    // GET ALL
    // =========================================================
    public async Task<List<DoctorDto>> GetAllAsync()
    {
        return await _context.Doctors
            .AsNoTracking()
            .Select(d => new DoctorDto
            {
                DoctorId = d.DoctorId,
                UserId = d.UserId,
                FullName = d.User.FullName,

                DepartmentId = d.DepartmentId,
                DepartmentName = d.Department.DepartmentName,

                DoctorCode = d.DoctorCode,
                Degree = d.Degree,
                Position = d.Position,
                Specialization = d.Specialization,
                ExperienceYears = d.ExperienceYears,
                Introduction = d.Introduction,
                ConsultationFee = d.ConsultationFee,
                IsActive = d.IsActive,

                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt
            })
            .ToListAsync();
    }


    // =========================================================
    // GET BY ID
    // =========================================================
    public async Task<DoctorDto?> GetByIdAsync(int id)
    {
        return await _context.Doctors
            .AsNoTracking()
            .Where(d => d.DoctorId == id)
            .Select(d => new DoctorDto
            {
                DoctorId = d.DoctorId,
                UserId = d.UserId,
                FullName = d.User.FullName,

                DepartmentId = d.DepartmentId,
                DepartmentName = d.Department.DepartmentName,

                DoctorCode = d.DoctorCode,
                Degree = d.Degree,
                Position = d.Position,
                Specialization = d.Specialization,
                ExperienceYears = d.ExperienceYears,
                Introduction = d.Introduction,
                ConsultationFee = d.ConsultationFee,
                IsActive = d.IsActive,

                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt
            })
            .FirstOrDefaultAsync();
    }

    public async Task<DoctorProfileDto?> GetMyProfileAsync(int userId)
    {
        return await _context.Doctors
            .AsNoTracking()
            .Where(d => d.UserId == userId)
            .Select(d => new DoctorProfileDto
            {
                DoctorId = d.DoctorId,
                DepartmentId = d.DepartmentId,
                DepartmentName = d.Department.DepartmentName,
                DoctorCode = d.DoctorCode,
                FullName = d.User.FullName,
                Email = d.User.Email,
                Phone = d.User.Phone,
                Degree = d.Degree,
                Position = d.Position,
                Specialization = d.Specialization,
                ExperienceYears = d.ExperienceYears,
                Introduction = d.Introduction,
                ConsultationFee = d.ConsultationFee,
                IsActive = d.IsActive
            })
            .FirstOrDefaultAsync();
    }

    public async Task<DoctorProfileDto?> UpdateMyProfileAsync(
        int userId,
        UpdateDoctorProfileDto dto)
    {
        var doctor = await _context.Doctors
            .Include(d => d.User)
            .FirstOrDefaultAsync(d => d.UserId == userId);

        if (doctor == null)
        {
            return null;
        }

        doctor.User.FullName = dto.FullName.Trim();
        doctor.User.Phone = dto.Phone?.Trim();
        doctor.User.UpdatedAt = DateTime.UtcNow;
        doctor.Degree = dto.Degree?.Trim();
        doctor.Position = dto.Position?.Trim();
        doctor.Specialization = dto.Specialization?.Trim();
        doctor.ExperienceYears = dto.ExperienceYears;
        doctor.Introduction = dto.Introduction?.Trim();
        doctor.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return await GetMyProfileAsync(userId);
    }


    // =========================================================
    // CREATE
    // Admin tạo ACCOUNT + DOCTOR
    // RoleId = 2 -> DOCTOR
    // =========================================================
    public async Task<DoctorDto> CreateAsync(CreateDoctorDto dto)
    {
        // -----------------------------------------------------
        // 1. Kiểm tra Department
        // -----------------------------------------------------
        var departmentExists = await _context.Departments
            .AnyAsync(d =>
                d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            throw new InvalidOperationException(
                "Department does not exist.");
        }


        // -----------------------------------------------------
        // 2. Chuẩn hóa dữ liệu
        // -----------------------------------------------------
        if (string.IsNullOrWhiteSpace(dto.Password))
        {
            throw new InvalidOperationException(
                "Password is required.");
        }

        var username = dto.Username.Trim();
        var email = dto.Email.Trim();
        var fullName = dto.FullName.Trim();
        var doctorCode = dto.DoctorCode.Trim();


        // -----------------------------------------------------
        // 3. Kiểm tra Username trùng
        // -----------------------------------------------------
        var usernameExists = await _context.Users
            .AnyAsync(u =>
                u.Username == username);

        if (usernameExists)
        {
            throw new InvalidOperationException(
                "Username already exists.");
        }


        // -----------------------------------------------------
        // 4. Kiểm tra Email trùng
        // -----------------------------------------------------
        var emailExists = await _context.Users
            .AnyAsync(u =>
                u.Email == email);

        if (emailExists)
        {
            throw new InvalidOperationException(
                "Email already exists.");
        }


        // -----------------------------------------------------
        // 5. Kiểm tra DoctorCode trùng
        // -----------------------------------------------------
        var doctorCodeExists = await _context.Doctors
            .AnyAsync(d =>
                d.DoctorCode.ToLower() ==
                doctorCode.ToLower());

        if (doctorCodeExists)
        {
            throw new InvalidOperationException(
                "Doctor code already exists.");
        }


        // -----------------------------------------------------
        // 6. Bắt đầu Transaction
        // -----------------------------------------------------
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // -------------------------------------------------
            // 7. Tạo User
            // -------------------------------------------------
            var user = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                FullName = fullName
            };

            _context.Users.Add(user);

            await _context.SaveChangesAsync();


            // -------------------------------------------------
            // 8. Gán Role DOCTOR
            //
            // RoleId:
            // 1 = ADMIN
            // 2 = DOCTOR
            // 3 = PATIENT
            // -------------------------------------------------

            var doctorRoleExists = await _context.Roles
                .AnyAsync(r => r.RoleId == 2);

            if (!doctorRoleExists)
            {
                throw new InvalidOperationException(
                    "Doctor role does not exist.");
            }

            var userRole = new UserRole
            {
                UserId = user.UserId,
                RoleId = 2
            };

            _context.UserRoles.Add(userRole);

            await _context.SaveChangesAsync();


            // -------------------------------------------------
            // 9. Tạo Doctor
            // -------------------------------------------------
            var doctor = new Doctor
            {
                UserId = user.UserId,
                DepartmentId = dto.DepartmentId,

                DoctorCode = doctorCode,
                Degree = dto.Degree,
                Position = dto.Position,
                Specialization = dto.Specialization,
                ExperienceYears = dto.ExperienceYears,
                Introduction = dto.Introduction,
                ConsultationFee = dto.ConsultationFee,
                IsActive = dto.IsActive,

                CreatedAt = DateTime.UtcNow
            };

            _context.Doctors.Add(doctor);

            await _context.SaveChangesAsync();


            // -------------------------------------------------
            // 10. Commit
            // -------------------------------------------------
            await transaction.CommitAsync();


            // -------------------------------------------------
            // 11. Trả về DoctorDto
            // -------------------------------------------------
            return (await GetByIdAsync(doctor.DoctorId))!;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }


    // =========================================================
    // UPDATE
    // Chỉ update thông tin Doctor
    // KHÔNG đổi User
    // KHÔNG đổi Role
    // =========================================================
    public async Task<DoctorDto?> UpdateAsync(
        int id,
        UpdateDoctorDto dto)
    {
        // -----------------------------------------------------
        // 1. Tìm Doctor
        // -----------------------------------------------------
        var doctor = await _context.Doctors
            .FirstOrDefaultAsync(d =>
                d.DoctorId == id);

        if (doctor == null)
            return null;


        // -----------------------------------------------------
        // 2. Kiểm tra Department
        // -----------------------------------------------------
        var departmentExists =
            await _context.Departments
                .AnyAsync(d =>
                    d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            throw new InvalidOperationException(
                "Department does not exist.");
        }


        // -----------------------------------------------------
        // 3. Chuẩn hóa DoctorCode
        // -----------------------------------------------------
        var doctorCode = dto.DoctorCode.Trim();


        // -----------------------------------------------------
        // 4. Kiểm tra DoctorCode trùng
        // -----------------------------------------------------
        var doctorCodeExists =
            await _context.Doctors
                .AnyAsync(d =>
                    d.DoctorId != id &&
                    d.DoctorCode.ToLower() ==
                    doctorCode.ToLower());

        if (doctorCodeExists)
        {
            throw new InvalidOperationException(
                "Doctor code already exists.");
        }


        // -----------------------------------------------------
        // 5. Update Doctor
        // -----------------------------------------------------
        doctor.DepartmentId = dto.DepartmentId;

        doctor.DoctorCode = doctorCode;
        doctor.Degree = dto.Degree;
        doctor.Position = dto.Position;
        doctor.Specialization = dto.Specialization;
        doctor.ExperienceYears = dto.ExperienceYears;
        doctor.Introduction = dto.Introduction;
        doctor.ConsultationFee = dto.ConsultationFee;
        doctor.IsActive = dto.IsActive;

        doctor.UpdatedAt = DateTime.UtcNow;


        // -----------------------------------------------------
        // 6. Save
        // -----------------------------------------------------
        await _context.SaveChangesAsync();


        // -----------------------------------------------------
        // 7. Return
        // -----------------------------------------------------
        return await GetByIdAsync(id);
    }


    // =========================================================
    // DELETE
    // =========================================================
    public async Task<bool> DeleteAsync(int id)
    {
        var doctor = await _context.Doctors
            .Include(d => d.DoctorSchedules)
            .FirstOrDefaultAsync(d =>
                d.DoctorId == id);

        if (doctor == null)
            return false;


        // Không cho xóa nếu Doctor đã có Schedule
        if (doctor.DoctorSchedules.Any())
        {
            throw new InvalidOperationException(
                "Cannot delete doctor because doctor has schedules.");
        }


        _context.Doctors.Remove(doctor);

        await _context.SaveChangesAsync();

        return true;
    }
}