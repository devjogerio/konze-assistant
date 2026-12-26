# 📋 Template de Comandos — Konze Assistant

Comandos padronizados para subir implementações, refatorações, correções e criar Pull Requests.

> Substitua `<branch>`, `<tipo>` e `<descricao>` pelos valores reais de cada tarefa.

---

## 1. Fluxo padrão (implementação, refatoração, correção)

### 1.1 Criar branch a partir de main
```bash
cd /Volumes/NVMe-512GB/projetos/konze-project
git checkout main
git pull origin main
git checkout -b feature/<descricao>
# ou para refatoração:
git checkout -b refactor/<descricao>
# ou para correção de bug:
git checkout -b fix/<descricao>
```

### 1.2 Fazer alterações e commitar
```bash
git add .
git commit -m "<tipo>: <descricao curta>

Corpo detalhado da mudança (opcional).

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

Exemplos de mensagem de commit:
```
feat: adiciona Dockerfile da API e docker-compose

fix: corrige 403 no push do GitHub Actions

refactor: extrai validação de CPF para packages/core

docs: atualiza ARQUITETURA_CLEAN_DDD.md com bounded contexts
```

### 1.3 Subir branch para o remoto
```bash
git push -u origin feature/<descricao>
```

### 1.4 Criar Pull Request (não rascunho)
```bash
gh pr create \
  --base main \
  --head feature/<descricao> \
  --title "<tipo>: <descricao>" \
  --body-file .github/pull_request_template.md
```

---

## 2. Atualizar branch com main (antes de criar PR)

```bash
git fetch origin main
git rebase origin/main
# Se houver conflito: resolver arquivos, depois:
git add .
git rebase --continue
git push --force-with-lease origin feature/<descricao>
```

---

## 3. Fazer merge do PR (após aprovação)

```bash
gh pr merge <numero-do-pr> --merge --delete-branch
# ou --rebase / --squash conforme preferência do time
```

---

## 4. Qualidade antes de commitar

```bash
# Node
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run build

# Python (serviço de IA)
cd services/ai
source .venv/bin/activate
ruff check src tests
ruff format --check src tests
mypy src
pytest
```

---

## 5. Comandos de infraestrutura (Docker)

```bash
# Subir ambiente local
docker compose up -d

# Derrubar
docker compose down

# Rebuild de um serviço
docker compose build api
docker compose up -d api

# Logs
docker compose logs -f api
```

---

## 6. Modelos de mensagem de commit (conventional commits)

| Tipo | Uso |
|------|-----|
| `feat:` | Nova funcionalidade |
| `fix:` | Correção de bug |
| `refactor:` | Refatoração sem mudança de comportamento |
| `docs:` | Documentação |
| `build:` | Build, CI, Docker, dependências |
| `test:` | Testes |
| `perf:` | Performance |
| `sec:` | Segurança |
| `chore:` | Tarefas rotineiras |

Formato: `<tipo>(escopo opcional): <descricao>`

---

## 7. Atalhos rápidos (copiar e colar)

```bash
# Feature completa em um fluxo
git checkout -b feature/minha-feature
# ... fazer alterações ...
git add .
git commit -m "feat: minha feature completa

Co-Authored-By: Claude Code <noreply@anthropic.com>"
git push -u origin feature/minha-feature
gh pr create --base main --head feature/minha-feature --title "feat: minha feature completa" --body-file .github/pull_request_template.md
```

---

Co-Authored-By: Claude Code <noreply@anthropic.com>
🤖 Generated with [Claude Code](https://claude.com/claude-code)
