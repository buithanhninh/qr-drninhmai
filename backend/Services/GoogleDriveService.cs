using Google.Apis.Auth.OAuth2;
using Google.Apis.Drive.v3;
using Google.Apis.Services;

namespace QR.Backend.Services
{
    public class GoogleDriveService
    {
        private readonly DriveService _service;
        private readonly string _folderId;

        public GoogleDriveService(IConfiguration configuration)
        {
            _folderId = configuration["GoogleDrive:FolderId"]
                ?? throw new InvalidOperationException("Google Drive folder ID is not configured.");

            var credentialsBase64 = configuration["GoogleDrive:CredentialsBase64"];
            var credentialsPath = configuration["GoogleDrive:CredentialsPath"] ?? "google-drive-key.json";

            using Stream stream = !string.IsNullOrWhiteSpace(credentialsBase64)
                ? new MemoryStream(Convert.FromBase64String(credentialsBase64))
                : File.OpenRead(credentialsPath);

            var credential = GoogleCredential
                .FromStream(stream)
                .CreateScoped(DriveService.Scope.DriveFile);

            _service = new DriveService(new BaseClientService.Initializer
            {
                HttpClientInitializer = credential,
                ApplicationName = "QR Code Generator App"
            });
        }

        public async Task<string?> UploadFileAsync(IFormFile file)
        {
            var fileMetadata = new Google.Apis.Drive.v3.Data.File()
            {
                Name = file.FileName,
                Parents = new List<string> { _folderId }
            };

            Google.Apis.Drive.v3.Data.File uploadedFile;
            using (var stream = file.OpenReadStream())
            {
                var request = _service.Files.Create(fileMetadata, stream, file.ContentType);
                request.Fields = "id, webViewLink";
                var progress = await request.UploadAsync();
                
                if (progress.Status == Google.Apis.Upload.UploadStatus.Failed)
                {
                    throw new Exception("Google Drive API Upload Failed: " + progress.Exception?.Message);
                }

                uploadedFile = request.ResponseBody;
            }

            // Ensure the uploaded file is strictly public for the QR codes
            var permission = new Google.Apis.Drive.v3.Data.Permission()
            {
                Type = "anyone",
                Role = "reader"
            };
            await _service.Permissions.Create(permission, uploadedFile.Id).ExecuteAsync();

            return uploadedFile?.WebViewLink;
        }
    }
}
