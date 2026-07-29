import { AlertCircle } from "lucide-react";
import { ApiError } from "@omnimam/shared";
import { getLocalizedErrorMessage, translate } from "@/i18n";
import { ErrorState } from "@/components/ui/error-state";

interface Props {
  error: unknown;
  title?: string;
  className?: string;
}

export function ApiErrorView({ error, title, className }: Props) {
  if (!error) return null;
  const apiError = error instanceof ApiError ? error : null;
  return (
    <ErrorState
      className={className}
      icon={<AlertCircle size={18} />}
      title={title || translate("errors.requestFailed")}
      message={getLocalizedErrorMessage(error)}
      detail={apiError ? translate("errors.httpCode", { status: apiError.status, code: apiError.code }) : undefined}
    />
  );
}
