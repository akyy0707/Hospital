using System.Text;
using System.Security.Claims;
using backend.Authorization;
using backend.Data;
using backend.Services.Finance;
using backend.Services.Hr;
using Microsoft.AspNetCore.Authorization;
using backend.Hubs;

using backend.Services;
using backend.Services.AuthService;
using backend.Services.UserService;
using backend.Services.Notification;
using backend.Services.ImagingResultService;
using backend.Services.LabResultService;
using backend.Services.NewsService;
using backend.Services.HealthArticleService;
using backend.Services.PatientService;
using backend.Services.AppointmentService;
using backend.Services.ServiceService;
using backend.Services.EncounterService;
using backend.Services.Billing;
using backend.Services.StaffScheduleService;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

// Nạp bí mật và cấu hình máy cục bộ từ backend/.env (không commit; mẫu ở .env.example).
backend.DotEnv.Load(Path.Combine(Directory.GetCurrentDirectory(), ".env"));

var builder = WebApplication.CreateBuilder(args);


// =====================================================
// DATABASE
// =====================================================

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new Exception(
        "Chưa cấu hình ConnectionStrings__DefaultConnection. Chép backend/.env.example thành backend/.env rồi điền giá trị.");
}

builder.Services.AddDbContext<HospitalDbContext>(options =>
    options.UseSqlServer(connectionString));

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?? ["http://localhost:5173"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// =====================================================
// SERVICES
// =====================================================

builder.Services.AddScoped<IAuthService, AuthService>();

builder.Services.AddScoped<IUserService, UserService>();
builder.Services.Configure<SepayOptions>(
    builder.Configuration.GetSection(SepayOptions.SectionName));
builder.Services.AddScoped<BillingService>();

builder.Services.AddScoped<INotificationService, NotificationService>();

builder.Services.AddScoped<IDepartmentService, DepartmentService>();

builder.Services.AddScoped<IDoctorService, DoctorService>();

builder.Services.AddScoped<IPatientService, PatientService>();
builder.Services.AddScoped<PatientEncounterService>();

builder.Services.AddScoped<IAppointmentService, AppointmentService>();
builder.Services.AddScoped<IAppointmentSlotService, AppointmentSlotService>();
builder.Services.AddScoped<
    IAppointmentSlotGenerationService,
    AppointmentSlotGenerationService>();

builder.Services.AddScoped<IServiceService, ServiceService>();
builder.Services.AddScoped<IEncounterService, EncounterService>();
builder.Services.AddScoped<ServiceOrderService>();
builder.Services.AddSingleton<LabResultFileStorage>();

// Services - Module Bệnh án / Chẩn đoán / Đơn thuốc (Người 4)
builder.Services.AddScoped<ClinicalAccessService>();
builder.Services.AddScoped<MedicalRecordService>();
builder.Services.AddScoped<DiagnosisService>();
builder.Services.AddScoped<MedicineService>();
builder.Services.AddScoped<PrescriptionService>();
builder.Services.AddScoped<PharmacyService>();

// =====================================================
// JWT
// =====================================================

// Khóa ký JWT hiện tại + khóa cũ còn trong giai đoạn chuyển tiếp (Jwt__PreviousKeys__0..n).
// Báo lỗi ngay khi khởi động nếu khóa thiếu hoặc quá ngắn.
var jwtKeyRing = JwtKeyRing.FromConfiguration(builder.Configuration);
builder.Services.AddSingleton(jwtKeyRing);

builder.Services
    .AddAuthentication(
        JwtBearerDefaults.AuthenticationScheme
    )
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,

                ValidateAudience = true,

                ValidateLifetime = true,

                ValidateIssuerSigningKey = true,

                ValidIssuer =
                    builder.Configuration["Jwt:Issuer"],

                ValidAudience =
                    builder.Configuration["Jwt:Audience"],

                IssuerSigningKeys = jwtKeyRing.ValidationKeys,

                ClockSkew = TimeSpan.Zero
            };

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userIdValue = context.Principal?.FindFirstValue(
                    ClaimTypes.NameIdentifier);
                if (!int.TryParse(userIdValue, out var userId))
                {
                    context.Fail("Token không có user id hợp lệ.");
                    return;
                }

                await using var scope = context.HttpContext.RequestServices
                    .CreateAsyncScope();
                var dbContext = scope.ServiceProvider
                    .GetRequiredService<HospitalDbContext>();
                var user = await dbContext.Users
                    .AsNoTracking()
                    .Include(x => x.UserRoles)
                    .ThenInclude(x => x.Role)
                    .FirstOrDefaultAsync(x => x.UserId == userId);

                if (user == null || !user.IsActive)
                {
                    context.Fail("Tài khoản không tồn tại hoặc đã bị vô hiệu hóa.");
                    return;
                }

                var tokenRoles = context.Principal!.FindAll(ClaimTypes.Role)
                    .Select(x => x.Value)
                    .ToHashSet(StringComparer.Ordinal);
                var currentRoles = user.UserRoles
                    .Select(x => x.Role.RoleName)
                    .ToHashSet(StringComparer.Ordinal);

                if (!tokenRoles.SetEquals(currentRoles))
                {
                    context.Fail("Quyền của tài khoản đã thay đổi; vui lòng đăng nhập lại.");
                    return;
                }

                // Gắn quyền hiện hành của các role thành claim "permission" cho [HasPermission].
                var permissionService = context.HttpContext.RequestServices
                    .GetRequiredService<PermissionService>();
                var permissions = await permissionService.GetPermissionsAsync(currentRoles);
                if (context.Principal!.Identity is ClaimsIdentity identity)
                {
                    identity.AddClaims(permissions.Select(p => new Claim(Permissions.ClaimType, p)));
                }
            },
            OnMessageReceived = context =>
            {
                var accessToken =
                    context.Request.Query["access_token"];

                var path =
                    context.HttpContext.Request.Path;

                if (!string.IsNullOrEmpty(accessToken)
                    &&
                    path.StartsWithSegments(
                        "/hubs/notification"))
                {
                    context.Token = accessToken;
                }

                return Task.CompletedTask;
            }
        };
    });


// =====================================================
// AUTHORIZATION
// =====================================================

builder.Services.AddAuthorization();
// Phân quyền theo quyền (permission) thay cho role cố định: [HasPermission(Permissions.X)].
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<PermissionService>();
builder.Services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();
builder.Services.AddScoped<RoleService>();
builder.Services.AddScoped<PayrollService>();
builder.Services.AddScoped<FinanceService>();


// =====================================================
// CONTROLLERS
// =====================================================

builder.Services.AddControllers();

// Services - Người 5
builder.Services.AddScoped<LabResultService>();
builder.Services.AddScoped<ImagingResultService>();
builder.Services.AddScoped<NewsService>();
builder.Services.AddScoped<HealthArticleService>();

builder.Services.AddScoped<
    IDoctorScheduleService,
    DoctorScheduleService>();
builder.Services.AddScoped<IStaffScheduleService, StaffScheduleService>();


// CORS cho frontend chạy bằng Live Server


// Swagger
// =====================================================
// SWAGGER
// =====================================================

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description = "Nhập JWT token."
        }
    );

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference(
                "Bearer",
                document
            )] = []
        }
    );
});

// =====================================================
// SIGNALR
// =====================================================

builder.Services.AddSignalR();

// Chạy sau reverse proxy (nginx trong Docker): nhận scheme/IP gốc từ X-Forwarded-*.
// Backend không mở cổng ra ngoài trong docker-compose nên tin mọi proxy trong mạng nội bộ.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI();
}

// =====================================================
// HTTP PIPELINE
// =====================================================

app.UseHttpsRedirection();

app.UseStaticFiles();

app.UseCors("Frontend");

app.UseAuthentication();

app.UseAuthorization();


app.MapControllers();

// Kiểm tra sống cho Docker / load balancer / bước deploy.
app.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();

app.MapHub<NotificationHub>(
    "/hubs/notification"
);

// Apply migrations and seed initial data before accepting requests.
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<HospitalDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

    try
    {
        var seedOptions = app.Configuration.GetSection(SeedOptions.SectionName).Get<SeedOptions>()
            ?? new SeedOptions();
        if (seedOptions.Enabled && app.Environment.IsProduction())
        {
            logger.LogWarning(
                "Seed__Enabled=true trên môi trường Production. Đổi mật khẩu tài khoản seed và tắt Seed__Enabled sau lần khởi tạo đầu tiên.");
        }

        await DbSeeder.SeedAsync(dbContext, seedOptions);
        logger.LogInformation("Database migration and seed completed successfully.");
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Database migration or seed failed.");
        throw;
    }
}

app.Run();