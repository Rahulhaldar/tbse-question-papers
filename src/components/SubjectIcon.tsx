import {
  Atom,
  BookOpen,
  Calculator,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Languages,
  ScrollText,
} from "lucide-react";

interface SubjectIconProps {
  subject: string;
  className?: string;
}

export function SubjectIcon({ subject, className = "h-4 w-4" }: SubjectIconProps) {
  const s = subject.toLowerCase();

  if (s.includes("math")) return <Calculator className={className} strokeWidth={1.75} />;
  if (s.includes("biology")) return <Dna className={className} strokeWidth={1.75} />;
  if (s.includes("chemistry") && !s.includes("physics")) {
    return <FlaskConical className={className} strokeWidth={1.75} />;
  }
  if (s.includes("physics")) return <Atom className={className} strokeWidth={1.75} />;
  if (s.includes("social")) return <Globe className={className} strokeWidth={1.75} />;
  if (s.includes("history")) return <ScrollText className={className} strokeWidth={1.75} />;
  if (s.includes("political")) return <Landmark className={className} strokeWidth={1.75} />;
  if (s.includes("education")) return <GraduationCap className={className} strokeWidth={1.75} />;
  if (s.includes("bengali") || s.includes("kokborok")) {
    return <Languages className={className} strokeWidth={1.75} />;
  }
  if (s.includes("it") || s.includes("vocational")) {
    return <Cpu className={className} strokeWidth={1.75} />;
  }

  return <BookOpen className={className} strokeWidth={1.75} />;
}
