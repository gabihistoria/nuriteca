# Como ligar o Premium de verdade

Tudo está pronto no código. Falta criar os itens na Stripe e publicar, nesta ordem.

## 1. Na Stripe (modo de teste primeiro)

1. **Medidor de excedentes**: Faturamento › Medidores › Criar. Nome do evento: `candeia_match_excedente`. Agregação: soma. Campo do cliente: `stripe_customer_id`.
2. **Produto "Candeia Premium"** com três preços recorrentes, **a cada 30 dias** (intervalo: dia, contagem: 30):
   - R$ 49,90 (BRL), US$ 12,99 (USD), € 12,99 (EUR).
3. **Produto "Match adicional"** com três preços **por uso**, ligados ao medidor acima, também a cada 30 dias:
   - R$ 2,99 (BRL), US$ 0,99 (USD), € 0,99 (EUR).
4. **Aviso (webhook)**: Desenvolvedores › Webhooks › Adicionar destino.
   - Endereço: `https://<endereço do worker>/api/stripe/aviso`
   - Eventos: `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`.

Copie os seis ids de preço (`price_...`) para `wrangler.jsonc` e guarde o segredo do aviso (`whsec_...`).

## 2. No banco e no worker

```
npx wrangler d1 execute candeia --remote --file=candeia-api/migracao-2026-12-10-premium.sql
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler deploy
```

A migração vem **antes** do deploy: o worker novo usa colunas que só existem depois dela.

## 3. Conferir

- `node --no-warnings candeia-api/testes-premium.mjs` (16 testes da automação).
- Na Stripe em modo de teste: assinar com o cartão 4242 4242 4242 4242 e ver o professor virar Premium.

## Como a automação funciona

- O Premium só liga, renova ou desliga pelo aviso da Stripe (`invoice.paid` etc.), conferido pela assinatura digital. O botão do site não liga nada sozinho.
- Ciclo = período da fatura (30 dias a partir da confirmação do pagamento). Premium vale enquanto `premium_ate` for maior que agora: sem renovação, selo e destaque saem sozinhos.
- Matches 1 a 20 do ciclo: inclusos. Do 21º em diante: excedente, enviado ao medidor com o id do match (a Stripe não conta duas vezes). A Stripe soma e cobra na fatura do fim do ciclo, junto com a renovação. Se o professor cancelou, os excedentes vão numa fatura final.
- Aviso repetido ou fora de ordem não é aplicado duas vezes nem zera o contador. Segunda assinatura por engano é cancelada e devolvida na hora.
- Avisos ao professor: faltam 4 matches, inclusos esgotados, primeiro excedente, renovação em até 3 dias, pagamento recusado, Premium encerrado.
- Premium e excedentes no fim do ciclo exigem **cartão** (Pix não permite cobrança automática). O match avulso continua podendo ser por Pix.
