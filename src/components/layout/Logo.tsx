import { Link } from 'react-router-dom';
import { MountainSnow } from 'lucide-react';

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2" aria-label="Lekali home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
        <MountainSnow className="h-5 w-5" strokeWidth={2.25} />
      </span>
      <span className="font-display text-xl font-bold tracking-tight text-foreground">lekali</span>
    </Link>
  );
}
