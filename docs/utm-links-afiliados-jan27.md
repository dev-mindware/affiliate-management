# Links UTM: campanha `afiliados_jan27`

Campanha do Programa de Afiliados Mindgest, de 5 a 28 de Janeiro de 2027. Todos os links levam para a página de registo do Portal de Parceiros, que guarda as UTMs (primeiro clique, 30 dias) e grava-as na conta do afiliado quando o registo é concluído.

- Base: `https://parceiros.mindware.ao/auth/register`
- `utm_campaign=afiliados_jan27` em todos os links
- Valores sempre em minúsculas e sem espaços (a API converte para minúsculas, mas convém manter os nomes iguais em todo o lado)

## Pago (Meta: Facebook e Instagram)

No Gerenciador de Anúncios, em cada anúncio:

1. **Website URL:** `https://parceiros.mindware.ao/auth/register`
2. **Parâmetros de URL** (a Meta preenche os valores entre chavetas sozinha):

```
utm_source={{site_source_name}}&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content={{ad.name}}&utm_term={{adset.name}}
```

Para isto funcionar, os nomes têm de ser exactamente estes:

- **Nome do anúncio** (vira `utm_content`): `video`, `flyer01_recomenda`, `flyer02_comissoes`, `flyer08_exemplo_kz`, `story_comissoes`
- **Nome do conjunto de anúncios** (vira `utm_term`): `profissionais`, `renda_extra`, `remarketing`

`{{site_source_name}}` dá `fb` (Facebook), `ig` (Instagram), `msg` (Messenger) ou `an` (Audience Network). É por isso que no relatório aparecem esses códigos no `utm_source` do tráfego pago.

Na descrição do anúncio basta escrever `parceiros.mindware.ao`: o link do botão é que leva as UTMs.

### Links completos resultantes (referência e testes)

Exemplo com `utm_source=fb`. No Instagram a Meta troca por `ig`.

| Anúncio (utm_content) | Conjunto (utm_term) | Link |
|---|---|---|
| `video` | `profissionais` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=video&utm_term=profissionais |
| `video` | `renda_extra` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=video&utm_term=renda_extra |
| `video` | `remarketing` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=video&utm_term=remarketing |
| `flyer01_recomenda` | `profissionais` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda&utm_term=profissionais |
| `flyer01_recomenda` | `renda_extra` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda&utm_term=renda_extra |
| `flyer01_recomenda` | `remarketing` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda&utm_term=remarketing |
| `flyer02_comissoes` | `profissionais` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes&utm_term=profissionais |
| `flyer02_comissoes` | `renda_extra` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes&utm_term=renda_extra |
| `flyer02_comissoes` | `remarketing` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes&utm_term=remarketing |
| `flyer08_exemplo_kz` | `profissionais` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz&utm_term=profissionais |
| `flyer08_exemplo_kz` | `renda_extra` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz&utm_term=renda_extra |
| `flyer08_exemplo_kz` | `remarketing` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz&utm_term=remarketing |
| `story_comissoes` | `profissionais` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=story_comissoes&utm_term=profissionais |
| `story_comissoes` | `renda_extra` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=story_comissoes&utm_term=renda_extra |
| `story_comissoes` | `remarketing` | https://parceiros.mindware.ao/auth/register?utm_source=fb&utm_medium=paid&utm_campaign=afiliados_jan27&utm_content=story_comissoes&utm_term=remarketing |

## Orgânico

Usar na bio, nos comentários, nas publicações e em mensagens. `utm_medium=organic`, sem `utm_term`.

### Facebook

| Peça (utm_content) | Link |
|---|---|
| `bio` | https://parceiros.mindware.ao/auth/register?utm_source=facebook&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=bio |
| `video` | https://parceiros.mindware.ao/auth/register?utm_source=facebook&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=video |
| `flyer01_recomenda` | https://parceiros.mindware.ao/auth/register?utm_source=facebook&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda |
| `flyer02_comissoes` | https://parceiros.mindware.ao/auth/register?utm_source=facebook&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes |
| `flyer08_exemplo_kz` | https://parceiros.mindware.ao/auth/register?utm_source=facebook&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz |

### Instagram

| Peça (utm_content) | Link |
|---|---|
| `bio` | https://parceiros.mindware.ao/auth/register?utm_source=instagram&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=bio |
| `video` | https://parceiros.mindware.ao/auth/register?utm_source=instagram&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=video |
| `flyer01_recomenda` | https://parceiros.mindware.ao/auth/register?utm_source=instagram&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda |
| `flyer02_comissoes` | https://parceiros.mindware.ao/auth/register?utm_source=instagram&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes |
| `flyer08_exemplo_kz` | https://parceiros.mindware.ao/auth/register?utm_source=instagram&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz |

### TikTok

| Peça (utm_content) | Link |
|---|---|
| `bio` | https://parceiros.mindware.ao/auth/register?utm_source=tiktok&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=bio |
| `video` | https://parceiros.mindware.ao/auth/register?utm_source=tiktok&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=video |
| `flyer01_recomenda` | https://parceiros.mindware.ao/auth/register?utm_source=tiktok&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda |
| `flyer02_comissoes` | https://parceiros.mindware.ao/auth/register?utm_source=tiktok&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes |
| `flyer08_exemplo_kz` | https://parceiros.mindware.ao/auth/register?utm_source=tiktok&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz |

### LinkedIn

| Peça (utm_content) | Link |
|---|---|
| `bio` | https://parceiros.mindware.ao/auth/register?utm_source=linkedin&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=bio |
| `video` | https://parceiros.mindware.ao/auth/register?utm_source=linkedin&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=video |
| `flyer01_recomenda` | https://parceiros.mindware.ao/auth/register?utm_source=linkedin&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda |
| `flyer02_comissoes` | https://parceiros.mindware.ao/auth/register?utm_source=linkedin&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes |
| `flyer08_exemplo_kz` | https://parceiros.mindware.ao/auth/register?utm_source=linkedin&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz |

### WhatsApp

| Peça (utm_content) | Link |
|---|---|
| `bio` | https://parceiros.mindware.ao/auth/register?utm_source=whatsapp&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=bio |
| `video` | https://parceiros.mindware.ao/auth/register?utm_source=whatsapp&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=video |
| `flyer01_recomenda` | https://parceiros.mindware.ao/auth/register?utm_source=whatsapp&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer01_recomenda |
| `flyer02_comissoes` | https://parceiros.mindware.ao/auth/register?utm_source=whatsapp&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer02_comissoes |
| `flyer08_exemplo_kz` | https://parceiros.mindware.ao/auth/register?utm_source=whatsapp&utm_medium=organic&utm_campaign=afiliados_jan27&utm_content=flyer08_exemplo_kz |

## Onde ver os resultados

- **Vercel Analytics** (projecto do Portal de Parceiros), separador Events:
  - `register_view`: a página de registo abriu com UTMs. Propriedades: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`.
  - `affiliate_signup`: registo concluído com sucesso, com as UTMs do primeiro clique.
- **API do Portal (admin):** `GET /api/admin/dashboard/attribution?date_from=2027-01-05&date_to=2027-01-28&utm_campaign=afiliados_jan27` devolve os registos agrupados por `utm_source`, `utm_medium`, `utm_content` e `utm_term`, com quantos já estão activos (aprovados). Registos sem UTMs aparecem como `(sem utm)`.
- Cada afiliado passa a ter os campos `utm_*` em `GET /api/admin/affiliates/:id`.

Nota: os eventos personalizados do Vercel Analytics exigem o plano Pro ou Enterprise (confirmar o plano da equipa no Vercel). No plano Hobby ficam só as visitas de página; nesse caso a fonte de verdade para registos por UTM é o endpoint da API acima.
