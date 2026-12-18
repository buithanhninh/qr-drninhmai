using System.Net;
using System.Net.Sockets;

namespace QR.Backend.Services
{
    /// <summary>Scan analytics keep only the network part of an address: /24 for IPv4, /48 for IPv6.</summary>
    public static class IpAnonymizer
    {
        /// <summary>Truncated address, or null when the value is not an IP address at all.</summary>
        public static string? Truncate(string? ip)
        {
            if (string.IsNullOrWhiteSpace(ip) || !IPAddress.TryParse(ip.Trim(), out var address)) return null;
            if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();

            var bytes = address.GetAddressBytes();
            if (address.AddressFamily == AddressFamily.InterNetwork)
            {
                bytes[3] = 0;
            }
            else if (address.AddressFamily == AddressFamily.InterNetworkV6)
            {
                for (var i = 6; i < bytes.Length; i++) bytes[i] = 0;
            }
            else
            {
                return null;
            }
            return new IPAddress(bytes).ToString();
        }
    }
}
