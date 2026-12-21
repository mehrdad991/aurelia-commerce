using System.Text;
using System.Text.RegularExpressions;

namespace Store.Application.Common;

public static partial class SlugHelper
{
    public static string GenerateSlug(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return Guid.NewGuid().ToString("N")[..8];

        var normalized = input.Trim().ToLowerInvariant();
        var sb = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            if (char.IsLetterOrDigit(ch))
                sb.Append(ch);
            else if (char.IsWhiteSpace(ch) || ch is '-' or '_' or '/' or '.')
                sb.Append('-');
        }

        var slug = MultiHyphenRegex().Replace(sb.ToString(), "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
    }

    public static string SanitizePlainText(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return string.Empty;

        // Strip script/style blocks and dangerous HTML tags to prevent stored XSS
        var withoutScripts = ScriptTagRegex().Replace(input, string.Empty);
        var withoutTags = HtmlTagRegex().Replace(withoutScripts, string.Empty);
        return withoutTags.Trim();
    }

    [GeneratedRegex("-{2,}")]
    private static partial Regex MultiHyphenRegex();

    [GeneratedRegex(@"<(script|style|iframe|object|embed)[^>]*>[\s\S]*?</\1>", RegexOptions.IgnoreCase)]
    private static partial Regex ScriptTagRegex();

    [GeneratedRegex(@"<[^>]+>")]
    private static partial Regex HtmlTagRegex();
}
