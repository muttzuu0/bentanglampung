import { Badge } from '@/components/ui';
import { CheckCircle, MinusCircle, AlertTriangle, Map, MapPinOff } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  type: 'domain_status' | 'thematic_status' | 'data_quality';
}

export function StatusBadge({ status, type }: StatusBadgeProps) {
  if (type === 'domain_status') {
    if (status === 'CLOSED / STABLE' || status === 'APPROVED') {
      return (
        <Badge variant="success" className="gap-1.5 px-3 py-1">
          <CheckCircle size={14} />
          <span>{status}</span>
        </Badge>
      );
    }
    if (status === 'ATTRIBUTE-ONLY') {
      return (
        <Badge variant="default" className="gap-1.5 px-3 py-1">
          <MinusCircle size={14} />
          <span>{status}</span>
        </Badge>
      );
    }
    if (status === 'BUSINESS-DECISION-REQUIRED' || status === 'REQUIRES REVIEW') {
      return (
        <Badge variant="warning" className="gap-1.5 px-3 py-1">
          <AlertTriangle size={14} />
          <span>{status}</span>
        </Badge>
      );
    }
  }

  if (type === 'thematic_status') {
    if (status === 'ENABLED') {
      return (
        <Badge variant="info" className="gap-1.5 px-3 py-1 bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300">
          <Map size={14} />
          <span>{status}</span>
        </Badge>
      );
    }
    return (
      <Badge variant="error" className="gap-1.5 px-3 py-1 text-surface-600 bg-surface-200 dark:bg-surface-700 dark:text-surface-300">
        <MapPinOff size={14} />
        <span>DISABLED</span>
      </Badge>
    );
  }

  if (type === 'data_quality') {
    if (status === 'SAFE') {
      return (
        <Badge variant="success" className="gap-1.5 px-3 py-1">
          <CheckCircle size={14} />
          <span>{status}</span>
        </Badge>
      );
    }
    return (
      <Badge variant="warning" className="gap-1.5 px-3 py-1">
        <AlertTriangle size={14} />
        <span>{status}</span>
      </Badge>
    );
  }

  return <Badge>{status}</Badge>;
}
