import { Clapperboard } from "lucide-react";

/** Makara para birimi için tek ikon. Mağaza ve Sahne aynı glifi kullanır (Disc radyo düğmesine benziyordu). */
export function MakaraIcon({ className }: { className?: string }) {
  return <Clapperboard className={className} aria-hidden="true" />;
}
