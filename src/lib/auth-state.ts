export interface AuthState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export const initialAuthState: AuthState = { status: "idle" };
