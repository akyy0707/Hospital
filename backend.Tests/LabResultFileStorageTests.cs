using backend.Services.LabResultService;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.FileProviders;

namespace backend.Tests;

public sealed class LabResultFileStorageTests
{
    [Fact]
    public async Task SaveForItemAsync_StoresValidPngOutsideWebRoot()
    {
        var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var storage = new LabResultFileStorage(new TestWebHostEnvironment(root));
            var file = CreateFile(
                "scan.png",
                "image/png",
                [137, 80, 78, 71, 13, 10, 26, 10]);

            await storage.SaveForItemAsync(27, file, CancellationToken.None);

            var saved = storage.OpenForItem(27);
            Assert.NotNull(saved);
            Assert.Equal("image/png", saved.Value.ContentType);
            Assert.Equal("/api/LabResults/items/27/file", LabResultFileStorage.FileUrlForItem(27));
            await saved.Value.Stream.DisposeAsync();
            Assert.True(File.Exists(Path.Combine(root, "App_Data", "lab-results", "item-27.png")));
            Assert.False(File.Exists(Path.Combine(root, "wwwroot", "item-27.png")));
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public async Task SaveForItemAsync_RejectsSpoofedImageAndPreservesExistingFile()
    {
        var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var storage = new LabResultFileStorage(new TestWebHostEnvironment(root));
            var validFile = CreateFile(
                "scan.jpg",
                "image/jpeg",
                [0xFF, 0xD8, 0xFF, 0x00]);
            await storage.SaveForItemAsync(9, validFile, CancellationToken.None);

            var duplicate = await Assert.ThrowsAsync<InvalidOperationException>(
                () => storage.SaveForItemAsync(9, validFile, CancellationToken.None));
            Assert.Contains("đã tồn tại", duplicate.Message);

            var spoofedFile = CreateFile("fake.png", "image/png", [1, 2, 3, 4, 5, 6, 7, 8]);
            await Assert.ThrowsAsync<ArgumentException>(
                () => storage.SaveForItemAsync(10, spoofedFile, CancellationToken.None));

            Assert.True(File.Exists(Path.Combine(root, "App_Data", "lab-results", "item-9.jpg")));
            Assert.False(File.Exists(Path.Combine(root, "App_Data", "lab-results", "item-10.png")));
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public async Task SaveForItemAsync_RejectsImagesOverTheLimit()
    {
        var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var storage = new LabResultFileStorage(new TestWebHostEnvironment(root));
            var contents = new byte[(int)LabResultFileStorage.MaxFileSize + 1];
            new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }.CopyTo(contents, 0);
            var file = CreateFile("large.png", "image/png", contents);

            var error = await Assert.ThrowsAsync<ArgumentException>(
                () => storage.SaveForItemAsync(11, file, CancellationToken.None));

            Assert.Contains("10 MB", error.Message);
            Assert.False(Directory.Exists(Path.Combine(root, "App_Data", "lab-results")));
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public async Task ReplaceForItemAsync_ReplacesThePreviousImageAndKeepsTheNewestExtension()
    {
        var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        try
        {
            var storage = new LabResultFileStorage(new TestWebHostEnvironment(root));
            await storage.SaveForItemAsync(
                12,
                CreateFile("old.jpg", "image/jpeg", [0xFF, 0xD8, 0xFF, 0x00]),
                CancellationToken.None);

            await storage.ReplaceForItemAsync(
                12,
                CreateFile("new.png", "image/png", [137, 80, 78, 71, 13, 10, 26, 10]),
                CancellationToken.None);

            var saved = storage.OpenForItem(12);
            Assert.NotNull(saved);
            Assert.Equal("image/png", saved.Value.ContentType);
            await saved.Value.Stream.DisposeAsync();
            Assert.False(File.Exists(Path.Combine(root, "App_Data", "lab-results", "item-12.jpg")));
            Assert.True(File.Exists(Path.Combine(root, "App_Data", "lab-results", "item-12.png")));
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    private static FormFile CreateFile(string fileName, string contentType, byte[] contents) =>
        new(new MemoryStream(contents), 0, contents.Length, "File", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = contentType
        };

    private sealed class TestWebHostEnvironment(string root) : IWebHostEnvironment
    {
        public string ApplicationName { get; set; } = nameof(LabResultFileStorageTests);
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public string WebRootPath { get; set; } = Path.Combine(root, "wwwroot");
        public string EnvironmentName { get; set; } = "Testing";
        public string ContentRootPath { get; set; } = root;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
