---
name: create-pull-request
description: Skill do Claude Code para criar Pull Requests usando o template padrão do konze-assistant, garantindo consistência, preenchimento obrigatório e rastreabilidade.
metadata:
  type: user
  version: "1.0"
---

# Skill: Criar Pull Request (konze-assistant)

Esta skill padroniza a criação de Pull Requests no repositório `devjogerio/konze-assistant`, usando o template em `.github/pull_request_template.md`.

## Quando usar

Sempre que o usuário solicitar:
- "crie um PR"
- "abra um pull request"
- "suba as mudanças para revisão"
- "crée o PR da branch X para main"

## Pré-requisitos (verificar antes de executar)

1. O usuário deve estar autenticado no `gh` CLI:
   ```bash
   gh auth status
   ```
   Se não estiver autenticado, oriente o usuário a rodar `gh auth login -h github.com`.

2. A branch deve ter commits e estar com histórico compatível com `main`:
   ```bash
   git fetch origin main
   git log --oneline origin/main..HEAD
   ```

3. Se o `git init` foi feito localmente (sem histórico compartilhado com o remoto), o usuário deve rebasear:
   ```bash
   git rebase origin/main
   git push --force-with-lease origin <branch>
   ```

## Passos da skill

### 1. Verificar status e branch atual

```bash
git status
git branch --show-current
```

Se houver mudanças não commitadas, oriente o usuário a commitar primeiro com uma mensagem descritiva.

### 2. Verificar se a branch está no remoto

```bash
git ls-remote --heads origin <branch-name>
```

Se não estiver, fazer push:
```bash
git push -u origin <branch-name>
```

### 3. Criar o PR usando o template

O GitHub preenche automaticamente o corpo do PR com o conteúdo de `.github/pull_request_template.md`. O comando deve ser:

```bash
gh pr create \
  --base main \
  --head <branch-name> \
  --title "<título descritivo>" \
  --body-file .github/pull_request_template.md
```

> **Nota:** Se o usuário quiser preencher interativamente, pode omitir `--body-file` e editar no editor padrão.

### 4. Reportar o resultado

Após criar o PR, informe ao usuário:
- URL do PR (ex: `https://github.com/devjogerio/konze-assistant/pull/123`)
- Que o PR está pronto para revisão (não é rascunho)
- Quaisquer avisos de CI ou conflitos

## Exemplo de execução

Usuário: "crie um PR da feature/konze-mobile-refactor para main"

Você:
1. Verifica `git status` e `git branch --show-current`
2. Executa `gh pr create --base main --head feature/konze-mobile-refactor --title "feat: ..." --body-file .github/pull_request_template.md`
3. Reporta a URL do PR

## Tratamento de erros comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `branch has no history in common with main` | `git init` local sem histórico do remoto | `git fetch origin main && git rebase origin/main && git push --force-with-lease` |
| `403 Permission denied` | Token sem escopo `repo` ou sem write access | Verificar token em `github.com/settings/tokens` e rodar `gh auth setup-git` |
| `gh not authenticated` | `gh` não logado | Rodar `gh auth login -h github.com` |

---

Co-Authored-By: Claude Code <noreply@anthropic.com>
🤖 Generated with [Claude Code](https://claude.com/claude-code)
