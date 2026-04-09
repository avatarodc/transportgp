import { AlertTriangle, X } from 'lucide-react';

interface ErrorAlertProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function ErrorAlert({ message, onDismiss, className = '' }: ErrorAlertProps) {
  return (
    <div className={`flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 ${className}`}>
      <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
      <p className="text-sm flex-1 whitespace-pre-line">{message}</p>
      {onDismiss && (
        <button onClick={onDismiss} className="text-red-400 hover:text-red-600 flex-shrink-0">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
