import Link from "next/link";
import { Icon } from "@workspace/ui";

const steps = [
  {
    title: "Copie o seu link",
    text: "Está no topo desta página. É ele que liga os clientes à sua conta.",
  },
  {
    title: "Envie a um negócio que conhece",
    text: "Temos mensagens de WhatsApp prontas, já com o seu link.",
    href: "/materiais",
    action: "Ver mensagens",
  },
  {
    title: "Veja quanto pode ganhar",
    text: "Recebe 20% do primeiro pagamento e 15% ou mais nas renovações.",
    href: "/simulador",
    action: "Abrir simulador",
  },
];

/** Mostrado enquanto o parceiro ainda não tem clientes ativos. */
export function GettingStartedCard() {
  return (
    <section className="rounded-lg border border-primary/20 bg-primary/5 p-4">
      <h2 className="text-base font-semibold">Comece em 3 passos</h2>
      <ol className="mt-3 grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {index + 1}
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold">{step.title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{step.text}</p>
              {step.href && (
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {step.action}
                  <Icon name="ArrowRight" className="size-3" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
