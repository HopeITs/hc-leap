export type AttachmentKind = 'smart_goals' | 'crystal_assessment';

interface StoredAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  sha256: string;
}

export async function uploadPdf(ownerId: string, kind: AttachmentKind, file: File): Promise<StoredAttachment> {
  if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Choose a PDF document.');
  }
  if (file.size < 5 || file.size > 5 * 1024 * 1024) {
    throw new Error('The PDF must be no larger than 5 MB.');
  }
  const response = await fetch('/api/program/attachments', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/pdf',
      'X-Leap-Request': '1',
      'X-Leap-Attachment-Kind': kind,
      'X-Leap-Attachment-Owner': ownerId,
      'X-Leap-Filename': encodeURIComponent(file.name),
    },
    body: file,
  });
  const payload = await response.json().catch(() => ({})) as { attachment?: StoredAttachment; error?: string };
  if (!response.ok || !payload.attachment) throw new Error(payload.error ?? 'The PDF could not be uploaded.');
  return payload.attachment;
}
