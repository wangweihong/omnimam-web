import { AlertCircle } from "lucide-react";
import { ApiError } from "@omnimam/shared";
import { getLocalizedErrorMessage, translate } from "@/i18n";

interface Props {
  error: unknown;
  title?: string;
}

export function ApiErrorView({ error, title }: Props) {
  if (!error) return null;
  const apiError = error instanceof ApiError ? error : null;
  return (
    <div className="error-box">
      <AlertCircle size={18} />
      <div>
        <strong>{title || translate("errors.requestFailed")}</strong>
        <p>{getLocalizedErrorMessage(error)}</p>
        {apiError ? <small>{translate("errors.httpCode", { status: apiError.status, code: apiError.code })}</small> : null}
      </div>
    </div>
  );
}
