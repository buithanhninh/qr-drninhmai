using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Services;
using ClosedXML.Excel;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Authorize(Policy = EventAccess.ManagerPolicy)]
    [Route("api")]
    public class ExportController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ExportController(AppDbContext context)
        {
            _context = context;
        }

        // GET /api/events/{eventId}/export
        [HttpGet("events/{eventId:int}/export")]
        public async Task<IActionResult> ExportTickets(int eventId)
        {
            var userId = User.GetManagerId();
            if (userId == null) return Unauthorized();
            var evt = await _context.Events
                .Include(e => e.Tickets)
                .Include(e => e.Sessions)
                .FirstOrDefaultAsync(e => e.Id == eventId && e.OrganizerId == userId && e.Status != "Deleted");

            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            var tickets = evt.Tickets
                .Where(t => t.Status != "Cancelled")
                .OrderBy(t => t.IssuedAt)
                .ToList();

            // Get check-in data
            var checkIns = await _context.EventCheckIns
                .Where(c => c.EventId == eventId)
                .Include(c => c.Session)
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("Danh Sách Khách Mời");

            // Header row
            var headers = new[] { "STT", "Mã Vé", "Họ Tên", "Email", "Số Điện Thoại", "Đơn Vị Công Tác", "Loại Vé", "Trạng Thái", "Ngày Phát Hành", "Đã Gửi Email" };
            var sessions = evt.Sessions.OrderBy(s => s.SortOrder).ThenBy(s => s.StartTime).ToList();

            // Base headers
            for (int i = 0; i < headers.Length; i++)
                ws.Cell(1, i + 1).Value = headers[i];

            // Session check-in columns
            int colOffset = headers.Length;
            for (int s = 0; s < sessions.Count; s++)
            {
                ws.Cell(1, colOffset + s + 1).Value = $"Check-in: {sessions[s].Title}";
            }
            if (sessions.Count == 0)
            {
                ws.Cell(1, colOffset + 1).Value = "Check-in";
            }

            // Style header
            var headerRange = ws.Range(1, 1, 1, colOffset + Math.Max(sessions.Count, 1));
            headerRange.Style.Font.Bold = true;
            headerRange.Style.Fill.BackgroundColor = XLColor.FromHtml("#7C3AED");
            headerRange.Style.Font.FontColor = XLColor.White;
            headerRange.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            // Data rows
            for (int i = 0; i < tickets.Count; i++)
            {
                var t = tickets[i];
                int row = i + 2;
                ws.Cell(row, 1).Value = i + 1;
                ws.Cell(row, 2).Value = t.TicketCode;
                ws.Cell(row, 3).Value = t.AttendeeName ?? "";
                ws.Cell(row, 4).Value = t.AttendeeEmail ?? "";
                ws.Cell(row, 5).Value = t.AttendeePhone ?? "";
                ws.Cell(row, 6).Value = t.Organization ?? "";
                ws.Cell(row, 7).Value = t.TicketType;
                ws.Cell(row, 8).Value = t.Status == "CheckedIn" ? "Đã Check-in" : t.Status == "Active" ? "Chờ" : t.Status;
                ws.Cell(row, 9).Value = VnTime.Format(t.IssuedAt, "dd/MM/yyyy HH:mm");
                ws.Cell(row, 10).Value = VnTime.Format(t.EmailSentAt, "dd/MM/yyyy HH:mm", "—");

                if (sessions.Count > 0)
                {
                    for (int s = 0; s < sessions.Count; s++)
                    {
                        var ci = checkIns.FirstOrDefault(c => c.TicketId == t.Id && c.SessionId == sessions[s].Id);
                        ws.Cell(row, colOffset + s + 1).Value = ci != null
                            ? $"✅ {VnTime.Format(ci.Timestamp, "HH:mm dd/MM")}"
                            : "—";
                    }
                }
                else
                {
                    var ci = checkIns.FirstOrDefault(c => c.TicketId == t.Id);
                    ws.Cell(row, colOffset + 1).Value = ci != null
                        ? $"✅ {VnTime.Format(ci.Timestamp, "HH:mm dd/MM")}"
                        : "—";
                }
            }

            // Auto-fit columns
            ws.Columns().AdjustToContents();

            // Summary sheet
            var summaryWs = workbook.Worksheets.Add("Thống Kê");
            summaryWs.Cell(1, 1).Value = "Sự kiện";
            summaryWs.Cell(1, 2).Value = evt.Title;
            summaryWs.Cell(2, 1).Value = "Mã sự kiện";
            summaryWs.Cell(2, 2).Value = evt.EventCode;
            summaryWs.Cell(3, 1).Value = "Địa điểm";
            summaryWs.Cell(3, 2).Value = evt.Location ?? "—";
            summaryWs.Cell(4, 1).Value = "Ngày bắt đầu";
            summaryWs.Cell(4, 2).Value = VnTime.Format(evt.StartDate, "dd/MM/yyyy HH:mm");
            summaryWs.Cell(5, 1).Value = "Ngày kết thúc";
            summaryWs.Cell(5, 2).Value = VnTime.Format(evt.EndDate, "dd/MM/yyyy HH:mm");
            summaryWs.Cell(6, 1).Value = "Tổng vé";
            summaryWs.Cell(6, 2).Value = tickets.Count;
            summaryWs.Cell(7, 1).Value = "Đã check-in";
            summaryWs.Cell(7, 2).Value = tickets.Count(t => t.Status == "CheckedIn");
            summaryWs.Cell(8, 1).Value = "Chưa đến";
            summaryWs.Cell(8, 2).Value = tickets.Count(t => t.Status == "Active");
            summaryWs.Cell(9, 1).Value = "Múi giờ";
            summaryWs.Cell(9, 2).Value = "Giờ Việt Nam (UTC+7)";
            summaryWs.Column(1).Style.Font.Bold = true;
            summaryWs.Columns().AdjustToContents();

            // Return as file download
            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            stream.Position = 0;

            var fileName = $"DanhSach_{evt.EventCode}_{VnTime.Format(DateTime.UtcNow, "yyyyMMdd")}.xlsx";
            return File(stream.ToArray(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                fileName);
        }
    }
}
