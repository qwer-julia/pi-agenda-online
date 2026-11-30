# Agenda Online (PI de Computação em Nuvem)

Aplicação de demonstração para pedidos de agendamento. Node.js 22 no Render, com Render Postgres.
Não verifica conflito de horários. Use somente dados fictícios.

## Rodar localmente
    npm ci
    npm run lint
    npm run coverage
    ADMIN_TOKEN=<um-token-seu> npm start      # sem DATABASE_URL, dados em memória

## Publicar
1. Envie o código para a branch `main` de um repositório no GitHub.
2. No Render: New > Blueprint, escolha o repositório e confira que web e banco estão no plano free.
3. O token da área restrita é gerado pelo Render: veja `ADMIN_TOKEN` em Environment. Não o exponha.

## CI/CD
O GitHub Actions roda sintaxe e testes (mínimo de 85% de linhas). O Render publica novos commits só se as checagens passarem.

## Limitações do plano gratuito
- O serviço pausa após 15 minutos sem tráfego e não escala além de uma instância.
- O banco expira 30 dias após a criação e não tem backup.
- Escalabilidade (não implementada): como os dados ficam no banco, a aplicação poderia usar várias instâncias em um plano pago.
- Domínio próprio não configurado: é usado o endereço `onrender.com`.
