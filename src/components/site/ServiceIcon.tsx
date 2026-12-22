import {
  Activity,
  Apple,
  Bath,
  Heart,
  PawPrint,
  Scissors,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  stethoscope: Stethoscope,
  syringe: Syringe,
  smile: Smile,
  activity: Activity,
  bath: Bath,
  scissors: Scissors,
  paw: PawPrint,
  apple: Apple,
  heart: Heart,
  sparkles: Sparkles,
};

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Heart;
  return <Icon className={className} aria-hidden="true" />;
}
