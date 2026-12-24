"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
    Field,
    FieldLabel,
    FieldContent,
    FieldError,
    FieldGroup,
    Input,
    Textarea,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    ButtonSubmit,
    Button
} from "@workspace/ui";
import { useCreateLead, useAllServices } from "@/hooks/affiliate";
import { toast } from "sonner";

const formSchema = z.object({
    client_nome: z.string().min(2, "Nome é obrigatório"),
    client_telefone: z.string().min(9, "Telefone inválido"),
    service_id: z.string().min(1, "Selecione um serviço"),
    notas: z.string().optional(),
});

interface RegisterLeadFormProps {
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function RegisterLeadForm({ onSuccess, onCancel }: RegisterLeadFormProps) {
    const { data: services, isLoading: loadingServices } = useAllServices();
    const { mutate: createLead, isPending } = useCreateLead();

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            client_nome: "",
            client_telefone: "",
            service_id: "",
            notas: "",
        },
    });

    function onSubmit(values: z.infer<typeof formSchema>) {
        const payload = {
            ...values,
            service_id: parseInt(values.service_id),
        };

        createLead(payload, {
            onSuccess: () => {
                toast.success("Lead registado com sucesso!");
                reset();
                onSuccess?.();
            },
            onError: (error: any) => {
                toast.error(error.response?.data?.detail || error.response?.data?.message || "Erro ao registar lead.");
            }
        });
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <FieldGroup className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Controller
                    control={control}
                    name="client_nome"
                    render={({ field, fieldState }) => (
                        <Field>
                            <FieldLabel>Nome do Cliente</FieldLabel>
                            <FieldContent>
                                <Input placeholder="Ex: Maria Fernandes" {...field} />
                                <FieldError errors={[fieldState.error]} />
                            </FieldContent>
                        </Field>
                    )}
                />
                <Controller
                    control={control}
                    name="client_telefone"
                    render={({ field, fieldState }) => (
                        <Field>
                            <FieldLabel>Telefone</FieldLabel>
                            <FieldContent>
                                <Input placeholder="Ex: 923 000 000" {...field} />
                                <FieldError errors={[fieldState.error]} />
                            </FieldContent>
                        </Field>
                    )}
                />
            </FieldGroup>

            <FieldGroup className="grid grid-cols-1 gap-4">
                <Controller
                    control={control}
                    name="service_id"
                    render={({ field, fieldState }) => (
                        <Field>
                            <FieldLabel>Serviço</FieldLabel>
                            <FieldContent>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione um serviço" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {services?.map((service) => (
                                            <SelectItem key={service.id} value={service.id.toString()}>
                                                {service.nome}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={[fieldState.error]} />
                            </FieldContent>
                        </Field>
                    )}
                />
            </FieldGroup>

            <Controller
                control={control}
                name="notas"
                render={({ field, fieldState }) => (
                    <Field>
                        <FieldLabel>Notas (Opcional)</FieldLabel>
                        <FieldContent>
                            <Textarea 
                                placeholder="Detalhes adicionais sobre o lead..." 
                                className="resize-none"
                                {...field} 
                            />
                            <FieldError errors={[fieldState.error]} />
                        </FieldContent>
                    </Field>
                )}
            />

            <p className="text-xs text-muted-foreground">
                Para clientes do Mindgest não precisa de registar um lead. Partilhe o seu link de
                parceiro e o cliente fica ligado à sua conta.
            </p>

            <div className="flex justify-end gap-3 pt-4 border-t">
                <Button 
                    type="button" 
                    variant="outline" 
                    onClick={onCancel}
                    className="w-full md:w-auto"
                >
                    Cancelar
                </Button>
                <ButtonSubmit isLoading={isPending} className="w-full md:w-auto">
                    Registar Lead
                </ButtonSubmit>
            </div>
        </form>
    );
}
