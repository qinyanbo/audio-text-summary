export interface AudioRecord {
  id?: number;
  audioBlob: Blob;
  audioUrl: string;
  transcript: string;
  summary?: string;
  language: string;
  duration?: number;
  createdAt: Date;
}
