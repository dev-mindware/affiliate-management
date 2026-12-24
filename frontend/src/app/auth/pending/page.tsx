import Image from "next/image";
import Link from "next/link";
import Logo from "@/assets/brand.png";
import { HeroImageSide } from "@/components/auth";
import {
  PARTNER_PROGRAM_VIDEO_URL,
  SUPPORT_EMAIL,
  SUPPORT_WHATSAPP_LABEL,
  supportWhatsappUrl,
} from "@/constants/support";
import { Button, Icon } from "@workspace/ui";

export const metadata = {
  title: "Pedido recebido",
  description: "O seu pedido para ser parceiro Mindware foi recebido.",
  robots: { index: false },
};

// Os mesmos passos do email de boas-vindas (renderOnboardingWelcome na API).
const steps = [
  {
    title: "Veja o vídeo sobre o programa",
    text: "Explica como funciona e como ganha comissões. Aproveite para subscrever o canal.",
    href: PARTNER_PROGRAM_VIDEO_URL,
    action: "Ver o vídeo",
  },
  {
    title: "Apresente-se por email",
    text: "Conte-nos em poucas linhas a sua experiência em vendas ou divulgação.",
    href: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Apresentação de parceiro")}`,
    action: `Escrever para ${SUPPORT_EMAIL}`,
  },
  {
    title: "Aguarde a aprovação",
    text: "Enviamos um email quando a conta estiver ativa. Só depois pode iniciar sessão.",
  },
];

export default function PendingPage() {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:block">
        <HeroImageSide />
      </div>

      <div className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center gap-2 text-center">
            <Image src={Logo} alt="Mindware" className="size-20" priority />
            <h1 className="text-2xl font-bold">Pedido recebido</h1>
            <p className="text-sm text-muted-foreground">
              A sua conta está a aguardar aprovação. Enquanto isso, siga estes passos.
            </p>
          </div>

          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3 rounded-lg border bg-card p-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold">{step.title}</h2>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                  {step.href && (
                    <a
                      href={step.href}
                      target={step.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="inline-block text-sm font-semibold text-primary hover:underline"
                    >
                      {step.action}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <Button asChild variant="outline" className="w-full">
            <a
              href={supportWhatsappUrl("Olá! Registei-me como parceiro Mindware e tenho uma dúvida.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="MessageCircle" className="size-4" />
              Falar no WhatsApp: {SUPPORT_WHATSAPP_LABEL}
            </a>
          </Button>

          <p className="text-center text-sm">
            <Link href="/auth/login" className="font-medium text-primary hover:underline">
              Ir para o início de sessão
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
