import type { UseFormSetError, FieldValues, Path } from "react-hook-form";
import { extractApiError } from "@/api/client";

export function applyApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>
): string {
  const api = extractApiError(error);
  if (api.fields) {
    for (const [name, message] of Object.entries(api.fields)) {
      setError(name as Path<T>, { type: "server", message });
    }
  }
  return api.error;
}
