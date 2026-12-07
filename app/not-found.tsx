import { SearchX } from 'lucide-react';
import { EmptyState } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="container-page max-w-xl py-16">
      <EmptyState icon={SearchX} title="Page not found" text="It may have been moved, or it belongs to another account." href="/" cta="Go home" />
    </div>
  );
}
