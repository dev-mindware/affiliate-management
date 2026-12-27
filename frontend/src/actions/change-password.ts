"use server";
import api from "@/services/api.server";
import { createSession } from "@/lib/session";

interface ChangePasswordResponse {
  access_token: string;
  refresh_token: string;
}

/**
 * Corre no servidor porque a API devolve tokens novos (os anteriores deixam de servir)
 * e os cookies de sessão são HttpOnly.
 */
export async function changePasswordAction(
  currentPassword: string,
  newPassword: string,
): Promise<{ success?: true; error?: string }> {
  try {
    const { data } = await api.post<ChangePasswordResponse>("/auth/change-password", {
      current_password: currentPassword,
      new_password: newPassword,
    });
    await createSession({ accessToken: data.access_token, refreshToken: data.refresh_token });
    return { success: true };
  } catch (error: any) {
    if (error.response?.status === 401) {
      return { error: "A sua sessão expirou. Actualize a página e tente novamente." };
    }
    const message = error.response?.data?.message || error.response?.data?.detail;
    return { error: typeof message === "string" ? message : "Erro ao alterar a palavra-passe." };
  }
}
