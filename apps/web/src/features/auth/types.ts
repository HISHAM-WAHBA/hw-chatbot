export interface AuthActionState {
  error: string | null;
  message: string | null;
}

export const INITIAL_AUTH_STATE: AuthActionState = {
  error: null,
  message: null,
};
