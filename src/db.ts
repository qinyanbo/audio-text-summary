import Dexie, { type Table } from 'dexie';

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

class AudioSummaryDB extends Dexie {
  records!: Table<AudioRecord>;

  constructor() {
    super('AudioSummaryDB');
    this.version(1).stores({
      records: '++id, createdAt',
    });
  }
}

export const db = new AudioSummaryDB();
