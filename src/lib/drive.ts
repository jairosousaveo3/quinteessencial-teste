// Utility to extract Google Drive file ID from a variety of shareable URLs.
// Returns null when the URL cannot be identified.
export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  const patterns: RegExp[] = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /\/document\/d\/([a-zA-Z0-9_-]+)/,
    /\/presentation\/d\/([a-zA-Z0-9_-]+)/,
    /\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/folders\/([a-zA-Z0-9_-]+)/,
  ];

  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function buildDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function buildDriveDownloadUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

export function buildDriveOpenUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

export interface DriveLinks {
  fileId: string;
  previewUrl: string;
  downloadUrl: string;
  openUrl: string;
}

export function processDriveUrl(url: string): DriveLinks | null {
  const fileId = extractDriveFileId(url);
  if (!fileId) return null;
  return {
    fileId,
    previewUrl: buildDrivePreviewUrl(fileId),
    downloadUrl: buildDriveDownloadUrl(fileId),
    openUrl: buildDriveOpenUrl(fileId),
  };
}

export function buildDriveThumbnailUrl(fileId: string, width = 1000): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

// Convert an arbitrary URL into something usable as an <img src>.
// - Google Drive share links → thumbnail URL (raw share URLs don't render in <img>).
// - Handles malformed/concatenated Drive URLs by taking the LAST valid id.
// - Other http(s)/data URLs are returned as-is.
export function toDisplayImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const idPatterns = [
    /\/file\/d\/([a-zA-Z0-9_-]{10,})/g,
    /\/document\/d\/([a-zA-Z0-9_-]{10,})/g,
    /\/presentation\/d\/([a-zA-Z0-9_-]{10,})/g,
    /\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})/g,
    /[?&]id=([a-zA-Z0-9_-]{10,})/g,
  ];
  for (const re of idPatterns) {
    const matches = [...trimmed.matchAll(re)];
    if (matches.length) return buildDriveThumbnailUrl(matches[matches.length - 1][1]);
  }

  if (/^(https?:|data:)/i.test(trimmed)) return trimmed;
  return null;
}