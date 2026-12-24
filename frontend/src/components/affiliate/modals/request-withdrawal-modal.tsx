"use client";

import { useEffect, useMemo, useState } from "react";
import {
    GlobalModal,
    Input,
    Button,
    Checkbox,
    Field,
    FieldLabel,
    FieldContent,
} from "@workspace/ui";
import { formatCurrency } from "@workspace/utils";
import { useModalStore } from "@workspace/hooks";
import { useRequestWithdrawal, useUpdateProfile, useWallet, useProfile } from "@/hooks/affiliate";
import { ANGOLAN_BANKS } from "@/constants/banks";
import { requiredIbanSchema } from "@/schemas/register";
import { toast } from "sonner";

const WITHDRAWAL_MINIMUM = 5000;

const groupFormatter = new Intl.NumberFormat("pt-AO");

export function RequestWithdrawalModal() {
    const { closeModal } = useModalStore();
    const { mutate: request, isPending } = useRequestWithdrawal();
    const { mutate: updateProfile } = useUpdateProfile();
    const { data: wallet } = useWallet();
    const { data: profile } = useProfile();

    const [valor, setValor] = useState("");
    const [useOther, setUseOther] = useState(false);
    const [contaBancaria, setContaBancaria] = useState("");
    const [banco, setBanco] = useState("");
    const [saveAccount, setSaveAccount] = useState(true);
    const [isConfirming, setIsConfirming] = useState(false);

    const registeredBanco = profile?.banco || "";
    const registeredConta = profile?.conta_bancaria || "";
    const hasRegisteredAccount = Boolean(registeredBanco && registeredConta);
    const available = Number(wallet?.saldo_disponivel || 0);

    // Se o utilizador não tem conta registada, força a introdução de uma alternativa.
    useEffect(() => {
        if (!hasRegisteredAccount) setUseOther(true);
    }, [hasRegisteredAccount]);

    const amount = useMemo(() => Number(valor.replace(/\D/g, "")), [valor]);
    const displayValor = valor ? groupFormatter.format(Number(valor.replace(/\D/g, ""))) : "";

    const handleValorChange = (raw: string) => {
        const digits = raw.replace(/\D/g, "");
        setValor(digits);
    };

    const finalBanco = useOther ? banco.trim() : registeredBanco;
    const finalConta = useOther ? contaBancaria.trim() : registeredConta;

    const handleReview = () => {
        if (isNaN(amount) || amount < WITHDRAWAL_MINIMUM) {
            toast.error("O valor mínimo para levantamento é de 5.000 Kz");
            return;
        }
        if (amount > available) {
            toast.error("O valor solicitado excede o seu saldo disponível.");
            return;
        }

        if (!finalBanco) {
            toast.error("Indique o banco.");
            return;
        }

        const ibanCheck = requiredIbanSchema.safeParse(finalConta);
        if (!ibanCheck.success) {
            toast.error(ibanCheck.error.issues[0]?.message || "IBAN inválido.");
            // O IBAN do perfil também pode estar errado: abre os campos para o corrigir.
            setUseOther(true);
            return;
        }

        setIsConfirming(true);
    };

    const handleConfirm = () => {
        request(
            { valor: amount, conta_bancaria: finalConta, banco: finalBanco },
            {
                onSuccess: () => {
                    toast.success("Pedido de levantamento enviado com sucesso!");
                    if (!hasRegisteredAccount && saveAccount) {
                        updateProfile(
                            { banco: finalBanco, conta_bancaria: finalConta },
                            { onError: () => toast.error("O pedido foi enviado, mas não foi possível guardar a conta no perfil.") },
                        );
                    }
                    setIsConfirming(false);
                    closeModal("request-withdrawal");
                    setValor("");
                    setContaBancaria("");
                    setBanco("");
                    setUseOther(!hasRegisteredAccount);
                },
                onError: (error: any) => {
                    toast.error(error.response?.data?.detail || error.response?.data?.message || "Erro ao pedir o levantamento.");
                },
            },
        );
    };

    return (
        <GlobalModal
            id="request-withdrawal"
            title={isConfirming ? "Confirmar levantamento" : "Pedir levantamento"}
            description={
                isConfirming
                    ? "Confirme os dados. A transferência é feita para esta conta."
                    : "Indique o valor e a conta bancária que recebe a transferência."
            }
        >
            {isConfirming ? (
                <div className="space-y-6">
                    <dl className="divide-y rounded-lg border text-sm">
                        <div className="flex justify-between gap-4 p-3">
                            <dt className="text-muted-foreground">Valor</dt>
                            <dd className="font-semibold">{formatCurrency(amount)}</dd>
                        </div>
                        <div className="flex justify-between gap-4 p-3">
                            <dt className="text-muted-foreground">Banco</dt>
                            <dd className="text-right font-medium">{finalBanco}</dd>
                        </div>
                        <div className="flex justify-between gap-4 p-3">
                            <dt className="text-muted-foreground">IBAN</dt>
                            <dd className="break-all text-right font-mono">{finalConta}</dd>
                        </div>
                    </dl>
                    <p className="text-xs text-muted-foreground">
                        Prazo habitual: 24h a 48h úteis. Avisamos quando a transferência for feita.
                    </p>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            className="flex-1"
                            disabled={isPending}
                            onClick={() => setIsConfirming(false)}
                        >
                            Corrigir
                        </Button>
                        <Button className="flex-1" loading={isPending} onClick={handleConfirm}>
                            Confirmar pedido
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <Field>
                        <FieldLabel htmlFor="amount">Valor (Kz)</FieldLabel>
                        <FieldContent>
                            <Input
                                id="amount"
                                type="text"
                                inputMode="numeric"
                                placeholder="Ex: 25.000"
                                value={displayValor}
                                onChange={(e) => handleValorChange(e.target.value)}
                            />
                            <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                                <span>Mínimo: {formatCurrency(WITHDRAWAL_MINIMUM)}</span>
                                <button
                                    type="button"
                                    className="font-medium text-primary hover:underline disabled:opacity-50"
                                    disabled={available < WITHDRAWAL_MINIMUM}
                                    onClick={() => setValor(String(Math.floor(available)))}
                                >
                                    Disponível: {formatCurrency(available)}
                                </button>
                            </div>
                        </FieldContent>
                    </Field>

                    {hasRegisteredAccount && (
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase text-muted-foreground">Conta registada</p>
                                    <p className="text-sm font-medium">{registeredBanco}</p>
                                    <p className="font-mono text-sm text-muted-foreground">{registeredConta}</p>
                                </div>
                            </div>
                            <label className="mt-3 flex items-center gap-2 text-sm">
                                <Checkbox checked={useOther} onCheckedChange={(v) => setUseOther(Boolean(v))} />
                                <span>Usar outra conta bancária</span>
                            </label>
                        </div>
                    )}

                    {useOther && (
                        <div className="space-y-4">
                            <Field>
                                <FieldLabel htmlFor="bank">Banco</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="bank"
                                        list="withdrawal-banks"
                                        placeholder="Ex: BAI, BFA, etc."
                                        value={banco}
                                        onChange={(e) => setBanco(e.target.value)}
                                    />
                                    <datalist id="withdrawal-banks">
                                        {ANGOLAN_BANKS.map((name) => (
                                            <option key={name} value={name} />
                                        ))}
                                    </datalist>
                                </FieldContent>
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="account">IBAN</FieldLabel>
                                <FieldContent>
                                    <Input
                                        id="account"
                                        placeholder="AO06.0040.0000.5660.0824.1017.4"
                                        value={contaBancaria}
                                        onChange={(e) => setContaBancaria(e.target.value)}
                                    />
                                </FieldContent>
                            </Field>
                            {!hasRegisteredAccount && (
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox checked={saveAccount} onCheckedChange={(v) => setSaveAccount(Boolean(v))} />
                                    <span>Guardar esta conta no meu perfil</span>
                                </label>
                            )}
                        </div>
                    )}

                    <div className="border-t pt-4">
                        <Button onClick={handleReview} className="w-full">
                            Continuar
                        </Button>
                    </div>
                </div>
            )}
        </GlobalModal>
    );
}
