using backend.Data;

namespace backend.Tests;

public class SeedOptionsTests
{
    [Fact]
    public void Content_seed_can_run_without_account_or_sample_data_seeding()
    {
        var options = new SeedOptions
        {
            Enabled = false,
            SampleData = false,
            Content = true
        };

        Assert.True(options.ShouldSeedContent);
    }

    [Fact]
    public void Explicitly_disabling_content_seed_is_respected()
    {
        var options = new SeedOptions
        {
            Enabled = true,
            SampleData = true,
            Content = false
        };

        Assert.False(options.ShouldSeedContent);
    }

    [Theory]
    [InlineData(true, true, true)]
    [InlineData(true, false, false)]
    [InlineData(false, true, false)]
    [InlineData(false, false, false)]
    public void Unconfigured_content_seed_keeps_legacy_sample_data_behavior(
        bool enabled,
        bool sampleData,
        bool expected)
    {
        var options = new SeedOptions
        {
            Enabled = enabled,
            SampleData = sampleData
        };

        Assert.Equal(expected, options.ShouldSeedContent);
    }
}
