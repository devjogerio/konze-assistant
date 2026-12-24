# Infraestrutura local

O `docker-compose.yml` sobe apenas as dependências de desenvolvimento:

- **PostgreSQL 17** em `localhost:5432` (banco `konze`, usuário `konze`).
- **Redis 7** em `localhost:6379`, usado pelas filas BullMQ na Fase 2.

## Comandos

```bash
npm run infra:up
npm run infra:down
```

As credenciais padrão são exclusivas para desenvolvimento local. Em staging e
produção, use serviços gerenciados e segredos injetados pelo provedor de nuvem.
O storage de arquivos (S3-compatível) será conectado na Fase 1; em produção,
o bucket deve ser privado e acessado apenas por URLs assinadas.
