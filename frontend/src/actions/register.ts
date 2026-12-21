"use server";
import api from "@/services/api.server";

export async function registerAction(data: any) {
  try {
    await api.post("/auth/register", {
      nome_completo: data.nome_completo,
      email: data.email,
      password: data.password,
      telefone: data.telefone || undefined,
      conta_bancaria: data.conta_bancaria || undefined,
      banco: data.banco || undefined,
      utm_source: data.utm_source || undefined,
      utm_medium: data.utm_medium || undefined,
      utm_campaign: data.utm_campaign || undefined,
      utm_content: data.utm_content || undefined,
      utm_term: data.utm_term || undefined,
    });

    return { success: true };
  } catch (error: any) {
    console.error("Register Error:", error.response?.data || error.message);
    const message =
      error.response?.data?.message ||
      error.response?.data?.detail ||
      "Erro ao realizar cadastro. Tente novamente.";
    return { error: message };
  }
}
