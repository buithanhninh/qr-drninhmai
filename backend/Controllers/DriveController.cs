using Microsoft.AspNetCore.Mvc;
using QR.Backend.Services;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DriveController : ControllerBase
    {
        private readonly GoogleDriveService _driveService;

        public DriveController(GoogleDriveService driveService)
        {
            _driveService = driveService;
        }

        [HttpPost("upload")]
        public async Task<IActionResult> UploadFile(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest("No file uploaded.");
            }

            try
            {
                string publicUrl = await _driveService.UploadFileAsync(file);
                
                return Ok(new {
                    success = true,
                    url = publicUrl,
                    message = "File uploaded to Google Drive successfully."
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }
    }
}
