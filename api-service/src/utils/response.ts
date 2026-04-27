export interface ApiResponse<T> {
  status: number;
  error: boolean;
  message: string;
  data: T | null;
  errors?: string[]; // Added an optional errors field
}

export function createResponse<T>(
  status: number,
  message: string,
  data: T | null = null,
  errors?: string[] // Accept errors as an optional argument
): ApiResponse<T> {
  return {
    status,
    error: status >= 400,
    message,
    data,
    ...(errors ? { errors } : {}), // Add errors only if they exist
  };
}
