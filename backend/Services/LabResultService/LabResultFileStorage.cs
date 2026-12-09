using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace backend.Services.LabResultService;

public sealed class LabResultFileStorage
{
    public const long MaxFileSize = 10 * 1024 * 1024;
    private static readonly byte[] PngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
    private readonly string _directory;

    public LabResultFileStorage(IWebHostEnvironment environment)
    {
        _directory = Path.Combine(environment.ContentRootPath, "App_Data", "lab-results");
    }

    public static string FileUrlForItem(int itemId) =>
        $"/api/LabResults/items/{itemId}/file";

    public static string ImagingFileUrlForItem(int itemId) =>
        $"/api/ImagingResults/items/{itemId}/file";

    public async Task SaveForItemAsync(int itemId, IFormFile file, CancellationToken cancellationToken)
    {
        if (itemId <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(itemId));
        }

        var extension = await ValidateImageAsync(file, cancellationToken);
        Directory.CreateDirectory(_directory);
        var path = GetPath(itemId, extension);

        FileStream output;
        try
        {
            output = new FileStream(
                path,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                81920,
                FileOptions.Asynchronous);
        }
        catch (IOException ex) when (System.IO.File.Exists(path))
        {
            throw new InvalidOperationException("Ảnh của chỉ định này đã tồn tại.", ex);
        }

        var completed = false;
        try
        {
            await using (output)
            {
                await file.CopyToAsync(output, cancellationToken);
            }
            completed = true;
        }
        finally
        {
            if (!completed)
            {
                System.IO.File.Delete(path);
            }
        }
    }

    public async Task ReplaceForItemAsync(
        int itemId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (itemId <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(itemId));
        }

        var extension = await ValidateImageAsync(file, cancellationToken);
        Directory.CreateDirectory(_directory);
        var temporaryPath = Path.Combine(_directory, $"item-{itemId}-{Guid.NewGuid():N}.tmp");

        try
        {
            await using (var output = new FileStream(
                temporaryPath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                81920,
                FileOptions.Asynchronous))
            {
                await file.CopyToAsync(output, cancellationToken);
            }

            var destinationPath = GetPath(itemId, extension);
            File.Move(temporaryPath, destinationPath, overwrite: true);
            foreach (var oldExtension in new[] { ".jpg", ".jpeg", ".png" })
            {
                if (oldExtension != extension)
                {
                    var oldPath = GetPath(itemId, oldExtension);
                    if (System.IO.File.Exists(oldPath))
                    {
                        System.IO.File.Delete(oldPath);
                    }
                }
            }
        }
        finally
        {
            if (System.IO.File.Exists(temporaryPath))
            {
                System.IO.File.Delete(temporaryPath);
            }
        }
    }

    public (FileStream Stream, string ContentType, string FileName)? OpenForItem(int itemId)
    {
        var images = new[] { ".jpg", ".jpeg", ".png" }
            .Select(extension => (Extension: extension, Path: GetPath(itemId, extension)))
            .Where(x => System.IO.File.Exists(x.Path))
            .OrderByDescending(x => System.IO.File.GetLastWriteTimeUtc(x.Path))
            .ToList();
        if (images.Count == 0)
        {
            return null;
        }

        var image = images[0];
        var contentType = image.Extension == ".png" ? "image/png" : "image/jpeg";
        return (
            System.IO.File.OpenRead(image.Path),
            contentType,
            $"clinical-result-{itemId}{image.Extension}");
    }

    public void DeleteForItem(int itemId)
    {
        foreach (var extension in new[] { ".jpg", ".jpeg", ".png" })
        {
            var path = GetPath(itemId, extension);
            if (System.IO.File.Exists(path))
            {
                System.IO.File.Delete(path);
            }
        }
    }

    private string GetPath(int itemId, string extension) =>
        Path.Combine(_directory, $"item-{itemId}{extension}");

    private static async Task<string> ValidateImageAsync(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file.Length <= 0)
        {
            throw new ArgumentException("Tệp ảnh không được để trống.");
        }

        if (file.Length > MaxFileSize)
        {
            throw new ArgumentException("Ảnh xét nghiệm không được vượt quá 10 MB.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var isPng = extension == ".png" && file.ContentType == "image/png";
        var isJpeg = extension is ".jpg" or ".jpeg" && file.ContentType == "image/jpeg";
        if (!isPng && !isJpeg)
        {
            throw new ArgumentException("Chỉ chấp nhận ảnh JPG hoặc PNG.");
        }

        await using var input = file.OpenReadStream();
        var header = new byte[8];
        var totalRead = 0;
        while (totalRead < header.Length)
        {
            var read = await input.ReadAsync(header.AsMemory(totalRead), cancellationToken);
            if (read == 0)
            {
                break;
            }

            totalRead += read;
        }

        var hasPngSignature = totalRead == PngSignature.Length &&
            header.AsSpan().SequenceEqual(PngSignature);
        var hasJpegSignature = totalRead >= 3 &&
            header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;

        if ((isPng && !hasPngSignature) || (isJpeg && !hasJpegSignature))
        {
            throw new ArgumentException("Nội dung tệp không khớp với định dạng ảnh JPG/PNG.");
        }

        return extension;
    }
}
