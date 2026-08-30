const KEY = 'salon_preview_draft';

export interface SalonPreviewDraft {
  companyName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  coverPhotoUrls: string[];
  address: string;
  city: string;
  phone: string;
  workingHours: string;
}

export function writeSalonPreviewDraft(draft: SalonPreviewDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // sessionStorage unavailable (private mode, etc.) — preview falls back to saved data.
  }
}

export function readSalonPreviewDraft(): SalonPreviewDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SalonPreviewDraft;
  } catch {
    return null;
  }
}
