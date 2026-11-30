export type ZoneId =
  | 'raw-warehouse'
  | 'dept-cutting'
  | 'wip-warehouse'
  | 'dept-assembly'
  | 'dept-upholstery'
  | 'finished-warehouse';

export type CameraPresetId = 'overview' | ZoneId;

export type AppMode = 'simulation' | 'audit';

export type CostingMethod = 'job-order' | 'process';

export type PersonnelRole = 'warehouse' | 'production' | 'accounting';

export interface ProductionStep {
  id: number;
  code: string;
  title: string;
  zoneId: ZoneId;
  documentName: string;
  documentCode: string;
  authorizedBy: string;
  description: string;
  journalDebit: string;
  journalCredit: string;
  amount: number;
}

export interface SkuItem {
  sku: string;
  name: string;
  category: 'Bahan Baku Utama' | 'Bahan Penolong' | 'Barang Dalam Proses' | 'Barang Jadi';
  zoneId: ZoneId;
  rackCode: string;
  unit: string;
  bookQty: number;
  physicalQty: number;
  unitCost: number;
  binCardUpdated: string;
}

export interface ZoneMetadata {
  id: ZoneId;
  shortLabel: string;
  title: string;
  englishTitle: string;
  roleType: 'Gudang (Penyimpanan)' | 'Departemen Produksi';
  authorizedRole: PersonnelRole;
  authorizedRoleLabel: string;
  accessControl: string;
  description: string;
  assets: string[];
  requiredDocs: string[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface AuditCase {
  id: string;
  code: string;
  title: string;
  zoneId: ZoneId;
  targetLabel: string;
  category: 'Stock Opname' | 'Segregation of Duties' | 'Otorisasi Dokumen' | 'Quality Control & Cut-off';
  markerPos: [number, number, number];
  evidenceSummary: string;
  bookRecord: string;
  physicalObservation: string;
  question: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
  correctJournal: string;
}

export interface JournalEntry {
  id: string;
  stepId: number;
  refDoc: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  timestamp: string;
}
