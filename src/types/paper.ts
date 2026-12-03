export type ExamSession = "Even" | "Odd" | "Other";

export interface PaperRecord {
  id: string;
  class: "Class 10" | "Class 12";
  classNumber: 10 | 12;
  year: number;
  subject: string;
  subjectNote: string;
  examType: ExamSession;
  examDetail: string;
  paperCode: string;
  filename: string;
  pdfPath: string;
  pdfUrl: string;
  rawUrl: string;
  cdnUrl: string;
  fileSize: number;
  fileSizeFormatted: string;
  modifiedDate: string;
}

export interface ArchiveZipMeta {
  class: string;
  classNumber: 10 | 12;
  filename: string;
  zipPath: string;
  zipUrl: string;
  rawZipUrl: string;
  paperCount: number;
  years: number[];
  fileSize: number;
  fileSizeFormatted: string;
}

export interface PapersCatalog {
  title: string;
  generatedAt: string;
  sourceRepo: string;
  totalPapers: number;
  archives?: {
    class10?: ArchiveZipMeta;
    class12?: ArchiveZipMeta;
  };
  papers: PaperRecord[];
}
