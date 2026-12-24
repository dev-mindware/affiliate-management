"use client";
import Link from "next/link";
import Image from "next/image";
import Logo from "@/assets/brand.png";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { ErrorMessage } from "@/utils/messages";
import { zodResolver } from "@hookform/resolvers/zod";
import { RegisterFormData, registerSchema } from "@/schemas";
import { ButtonSubmit, Input } from "@workspace/ui";
import { registerAction } from "@/actions/register";
import { trackMetaEvent } from "@/lib/meta-pixel";

export function RegisterForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    defaultValues: {
      nome_completo: "",
      email: "",
      password: "",
      telefone: "",
    },
  });

  async function handleRegister(data: RegisterFormData) {
    try {
      const res = await registerAction(data);

      if (res.error) {
        ErrorMessage(res.error);
        return;
      }

      trackMetaEvent("CompleteRegistration");
      router.push("/auth/pending");
    } catch (error) {
      console.error(error);
      ErrorMessage("Ocorreu um erro inesperado. Tente novamente.");
    }
  }

  return (
    <form onSubmit={handleSubmit(handleRegister)} className="flex flex-col gap-6 max-h-[90vh] overflow-y-auto pr-2 scrollbar-thin">
      <div className="flex flex-col items-center gap-2 text-center">
        <Image src={Logo} alt="Logo" className="size-20" />
        <h1 className="text-2xl font-bold">Criar conta de parceiro</h1>
      </div>

      <div className="grid gap-4">
        <div className="flex flex-col gap-1.5">
          <Input
            type="text"
            label="Nome Completo"
            placeholder="O seu nome completo"
            {...register("nome_completo")}
            error={errors.nome_completo?.message}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Input
            type="email"
            label="Email"
            placeholder="exemplo@mindware.ao"
            {...register("email")}
            autoComplete="email"
            error={errors.email?.message}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Input
            type="password"
            label="Palavra-passe"
            placeholder="Pelo menos 6 caracteres"
            {...register("password")}
            autoComplete="new-password"
            error={errors.password?.message}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Input
            type="text"
            inputMode="tel"
            label="Telefone"
            placeholder="+244 923 000 000"
            {...register("telefone")}
            autoComplete="tel"
            error={errors.telefone?.message}
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Os dados bancários só são pedidos quando fizer o primeiro levantamento.
        </p>
      </div>

      <ButtonSubmit className="mt-2" isLoading={isSubmitting}>
        {isSubmitting ? "" : "Criar conta"}
      </ButtonSubmit>

      <div className="text-center text-sm text-muted-foreground mt-2">
        Já tem uma conta?{" "}
        <Link href="/auth/login" className="text-primary hover:underline font-medium">
          Entrar
        </Link>
      </div>
    </form>
  );
}
