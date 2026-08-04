using QRCoder;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace QR.Backend.Services
{
    public class QRCodeGeneratorService
    {
        public string GenerateBase64QRCode(string payloadText)
        {
            if (string.IsNullOrEmpty(payloadText)) return string.Empty;

            using var qrGenerator = new QRCodeGenerator();
            using var qrCodeData = qrGenerator.CreateQrCode(payloadText, QRCodeGenerator.ECCLevel.H);
            using var qrCode = new PngByteQRCode(qrCodeData);
            
            // Generate PNG bytes
            byte[] qrCodeImage = qrCode.GetGraphic(20);
            return Convert.ToBase64String(qrCodeImage);
        }

        public string GenerateShortCode(int length = 6)
        {
            const string chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            var bytes = new byte[length];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(bytes);
            }
            var result = new StringBuilder(length);
            foreach (var b in bytes)
            {
                result.Append(chars[b % chars.Length]);
            }
            return result.ToString();
        }
        
        public string FormatPayload(string type, JsonElement content)
        {
            try 
            {
                switch(type.ToUpper())
                {
                    case "URL":
                        return content.GetProperty("url").GetString() ?? "";
                    case "WIFI":
                        var ssid = content.GetProperty("ssid").GetString();
                        var pwd = content.GetProperty("password").GetString();
                        var wifiType = content.GetProperty("encryption").GetString(); // WPA, WEP
                        return $"WIFI:S:{ssid};T:{wifiType};P:{pwd};;";
                    case "TEXT":
                        return content.GetProperty("text").GetString() ?? "";
                    case "VCARD":
                        var fname = content.GetProperty("firstName").GetString();
                        var lname = content.GetProperty("lastName").GetString();
                        var phone = content.GetProperty("phone").GetString();
                        var org = content.GetProperty("company").GetString();
                        return $"BEGIN:VCARD\nVERSION:3.0\nN:{lname};{fname}\nORG:{org}\nTEL:{phone}\nEND:VCARD";
                    default:
                        return "";
                }
            } catch {
                return "";
            }
        }
    }
}
