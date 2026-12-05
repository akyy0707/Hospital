using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class MedicalRecordService
{
    private readonly HospitalDbContext _context;

    public MedicalRecordService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<MedicalRecordLookupDto>> SearchPatientsAsync(
        string name,
        ClinicalActor actor,
        CancellationToken cancellationToken)
    {
        var patients = _context.Patients
            .AsNoTracking()
            .Where(patient => patient.User.FullName.Contains(name));

        if (!actor.IsAdmin)
        {
            if (actor.DoctorId is not int doctorId)
                return [];

            patients = patients.Where(patient => _context.Appointments.Any(appointment =>
                appointment.PatientId == patient.PatientId &&
                appointment.DoctorId == doctorId &&
                appointment.Status != "Cancelled"));
        }

        return await patients
            .OrderBy(patient => patient.User.FullName)
            .Take(20)
            .Select(patient => new MedicalRecordLookupDto(
                patient.PatientId,
                patient.User.FullName))
            .ToListAsync(cancellationToken);
    }

    public async Task<List<MedicalRecordLookupDto>> SearchDoctorsAsync(
        string name,
        ClinicalActor actor,
        CancellationToken cancellationToken)
    {
        var doctors = _context.Doctors
            .AsNoTracking()
            .Where(doctor => doctor.User.FullName.Contains(name));

        if (!actor.IsAdmin)
        {
            if (actor.DoctorId is not int doctorId)
                return [];

            doctors = doctors.Where(doctor => doctor.DoctorId == doctorId);
        }

        return await doctors
            .OrderBy(doctor => doctor.User.FullName)
            .Take(20)
            .Select(doctor => new MedicalRecordLookupDto(
                doctor.DoctorId,
                doctor.User.FullName))
            .ToListAsync(cancellationToken);
    }

    // Tạo bệnh án từ 1 Appointment đã có (bệnh nhân đến khám)
    public async Task<(bool Success, string? Error, MedicalRecordDetailDto? Data)> CreateAsync(CreateMedicalRecordDto dto)
    {
        var appointment = await _context.Appointments
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.MedicalRecord)
            .Include(a => a.Encounter)
            .FirstOrDefaultAsync(a => a.AppointmentId == dto.AppointmentId);

        if (appointment == null)
            return (false, "Không tìm thấy lịch hẹn.", null);

        if (appointment.Status == "Cancelled")
            return (false, "Không thể tạo bệnh án cho lịch hẹn đã hủy.", null);

        if (appointment.MedicalRecord != null)
            return (false, "Lịch hẹn này đã có bệnh án.", null);

        var record = new MedicalRecord
        {
            PatientId = appointment.PatientId,
            DoctorId = appointment.DoctorId,
            AppointmentId = appointment.AppointmentId,
            EncounterId = appointment.Encounter?.EncounterId,
            DepartmentId = appointment.DepartmentId,
            VisitDate = DateTime.Now,
            Symptoms = dto.Symptoms,
            Examination = dto.Examination,
            Conclusion = dto.Conclusion,
            Treatment = dto.Treatment,
            Note = dto.Note
        };

        _context.MedicalRecords.Add(record);

        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(record.MedicalRecordId));
    }

    // Cập nhật nội dung bệnh án
    public async Task<(bool Success, string? Error, MedicalRecordDetailDto? Data)> UpdateAsync(int id, UpdateMedicalRecordDto dto)
    {
        var record = await _context.MedicalRecords.FirstOrDefaultAsync(m => m.MedicalRecordId == id);
        if (record == null)
            return (false, "Không tìm thấy bệnh án.", null);

        if (record.Status == "Signed")
            return (false, "Bệnh án đã được ký sau khi kết thúc lượt khám, không thể chỉnh sửa.", null);

        record.Symptoms = dto.Symptoms;
        record.Examination = dto.Examination;
        record.Conclusion = dto.Conclusion;
        record.Treatment = dto.Treatment;
        record.Note = dto.Note;

        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(id));
    }

    // Xem chi tiết 1 bệnh án (kèm chẩn đoán + đơn thuốc)
    public async Task<MedicalRecordDetailDto?> GetByIdAsync(int id)
    {
        var record = await _context.MedicalRecords
            .Include(m => m.Patient).ThenInclude(p => p.User)
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Diagnoses)
            .Include(m => m.Prescriptions).ThenInclude(p => p.PrescriptionItems)
            .FirstOrDefaultAsync(m => m.MedicalRecordId == id);

        if (record == null) return null;

        return new MedicalRecordDetailDto
        {
            MedicalRecordId = record.MedicalRecordId,
            PatientId = record.PatientId,
            PatientName = record.Patient.User.FullName,
            DoctorId = record.DoctorId,
            DoctorName = record.Doctor.User.FullName,
            AppointmentId = record.AppointmentId,
            VisitDate = record.VisitDate,
            Symptoms = record.Symptoms,
            Examination = record.Examination,
            Conclusion = record.Conclusion,
            Treatment = record.Treatment,
            Note = record.Note,
            Diagnoses = record.Diagnoses.Select(d => new DiagnosisDto
            {
                DiagnosisId = d.DiagnosisId,
                MedicalRecordId = d.MedicalRecordId,
                DiagnosisCode = d.DiagnosisCode,
                DiagnosisName = d.DiagnosisName,
                Description = d.Description,
                IsPrimary = d.IsPrimary
            }).ToList(),
            Prescriptions = record.Prescriptions.Select(p => new PrescriptionSummaryDto
            {
                PrescriptionId = p.PrescriptionId,
                MedicalRecordId = p.MedicalRecordId,
                PrescriptionCode = p.PrescriptionCode,
                PrescriptionDate = p.PrescriptionDate,
                ItemCount = p.PrescriptionItems.Count
            }).ToList()
        };
    }

    // Xem lịch sử bệnh án của 1 bệnh nhân (mới nhất trước)
    public async Task<List<MedicalRecordListItemDto>> GetHistoryByPatientAsync(int patientId)
    {
        return await _context.MedicalRecords
            .Include(m => m.Patient).ThenInclude(p => p.User)
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Diagnoses)
            .Where(m => m.PatientId == patientId)
            .OrderByDescending(m => m.VisitDate)
            .Select(m => new MedicalRecordListItemDto
            {
                MedicalRecordId = m.MedicalRecordId,
                AppointmentId = m.AppointmentId,
                PatientId = m.PatientId,
                PatientName = m.Patient.User.FullName,
                DoctorId = m.DoctorId,
                DoctorName = m.Doctor.User.FullName,
                VisitDate = m.VisitDate,
                Conclusion = m.Conclusion,
                PrimaryDiagnosisName = m.Diagnoses
                    .Where(d => d.IsPrimary)
                    .Select(d => d.DiagnosisName)
                    .FirstOrDefault()
            })
            .ToListAsync();
    }

    // Danh sách bệnh án theo bác sĩ (bác sĩ xem các ca mình đã khám)
    public async Task<List<MedicalRecordListItemDto>> GetByDoctorAsync(int doctorId)
    {
        return await _context.MedicalRecords
            .Include(m => m.Patient).ThenInclude(p => p.User)
            .Include(m => m.Doctor).ThenInclude(d => d.User)
            .Include(m => m.Diagnoses)
            .Where(m => m.DoctorId == doctorId)
            .OrderByDescending(m => m.VisitDate)
            .Select(m => new MedicalRecordListItemDto
            {
                MedicalRecordId = m.MedicalRecordId,
                AppointmentId = m.AppointmentId,
                PatientId = m.PatientId,
                PatientName = m.Patient.User.FullName,
                DoctorId = m.DoctorId,
                DoctorName = m.Doctor.User.FullName,
                VisitDate = m.VisitDate,
                Conclusion = m.Conclusion,
                PrimaryDiagnosisName = m.Diagnoses
                    .Where(d => d.IsPrimary)
                    .Select(d => d.DiagnosisName)
                    .FirstOrDefault()
            })
            .ToListAsync();
    }
}
