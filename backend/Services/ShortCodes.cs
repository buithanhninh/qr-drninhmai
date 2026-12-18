using System.Security.Cryptography;

namespace QR.Backend.Services
{
    /// <summary>Random short codes for dynamic QR links (/q/{code}).</summary>
    public static class ShortCodes
    {
        private const string Alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

        public static string New(int length = 6)
        {
            var chars = new char[length];
            for (var i = 0; i < length; i++)
                chars[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
            return new string(chars);
        }
    }
}
