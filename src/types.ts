export type ScanMode = 'standard' | 'alternate';
export type ScanPass = 'odd' | 'even';
export type AppView = 'camera' | 'review';

export interface ScannedPage {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  source: 'standard' | 'odd' | 'even';
  filtered: boolean;
  createdAt: number;
}
