/**
 * Konze Mobile — Modelos de Mensagem e Editor de Template (mockup 11)
 * Lista pesquisável, criação/edição com variáveis dinâmicas (nome_motorista,
 * placa, valor_pix), validação e prévia ao vivo no formato WhatsApp.
 */

import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';

import { useToast } from '../../app/MobileAppShell';
import type { MessageTemplate } from '../../demo/data';
import {
  DEFAULT_SAMPLE_VARS,
  TEMPLATE_VARIABLES,
  renderTemplate,
  validateTemplateDraft,
  type FieldErrors,
} from '../../demo/operations';
import { useDemoStore } from '../../demo/store';
import { Icon } from '../../shared/components/Icon';
import {
  KButton,
  KConfirmModal,
  KDetailSheet,
  KEmptyState,
} from '../../shared/components/mobile-components';

interface EditorState {
  readonly id: string | null;
  readonly name: string;
  readonly content: string;
}

export function MobileTemplatesScreen() {
  const notify = useToast();
  const { state, dispatch } = useDemoStore();
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmDelete, setConfirmDelete] = useState<MessageTemplate | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return state.templates;
    return state.templates.filter(
      (template) =>
        template.name.toLowerCase().includes(normalized) ||
        template.content.toLowerCase().includes(normalized),
    );
  }, [state.templates, query]);

  const openEditor = (template?: MessageTemplate) => {
    setEditor(
      template
        ? { id: template.id, name: template.name, content: template.content }
        : { id: null, name: '', content: '' },
    );
    setErrors({});
  };

  const insertVariable = (key: string) => {
    if (!editor) return;
    const token = `{{${key}}}`;
    const textarea = contentRef.current;
    if (textarea && typeof textarea.selectionStart === 'number') {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd ?? start;
      const next = editor.content.slice(0, start) + token + editor.content.slice(end);
      setEditor({ ...editor, content: next });
      setErrors({ ...errors, content: '' });
      window.requestAnimationFrame(() => {
        textarea.focus();
        const caret = start + token.length;
        textarea.setSelectionRange(caret, caret);
      });
      return;
    }
    setEditor({ ...editor, content: `${editor.content}${token}` });
  };

  const save = () => {
    if (!editor) return;
    const nextErrors = validateTemplateDraft(editor.name, editor.content);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const template: MessageTemplate = {
      id: editor.id ?? `tpl-${Date.now()}`,
      name: editor.name.trim(),
      content: editor.content.trim(),
    };
    dispatch({ type: 'SAVE_TEMPLATE', template, isNew: editor.id === null });
    notify(`Modelo “${template.name}” ${editor.id === null ? 'criado' : 'atualizado'}.`);
    setEditor(null);
  };

  const previewText = editor
    ? renderTemplate(editor.content, DEFAULT_SAMPLE_VARS).trim()
    : '';

  return (
    <div className="m-screen kv-screen">
      <Link to="/app/mais" className="kv-back">
        <Icon name="arrowLeft" size={16} /> Mais e Configurações
      </Link>

      <header className="kv-head">
        <div>
          <span className="kv-eyebrow">Automação WhatsApp</span>
          <h1 className="kv-title">Modelos de Mensagem</h1>
          <p className="kv-subtitle">
            {state.templates.length} templates ativos • Cobrança, Vistoria e Fidelidade
          </p>
        </div>
        <button
          type="button"
          className="kv-icon-btn"
          aria-label="Novo modelo de mensagem"
          onClick={() => openEditor()}
        >
          <Icon name="plus" size={19} />
        </button>
      </header>

      <label className="kv-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar template..."
          aria-label="Buscar template"
        />
        {query ? (
          <button
            type="button"
            className="kv-search-clear"
            aria-label="Limpar busca"
            onClick={() => setQuery('')}
          >
            <Icon name="x" size={13} />
          </button>
        ) : null}
      </label>

      <div className="kv-list">
        {filtered.map((template) => (
          <article
            key={template.id}
            className="kv-template-card"
            role="button"
            tabIndex={0}
            aria-label={`Editar modelo ${template.name}`}
            onClick={() => openEditor(template)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openEditor(template);
              }
            }}
          >
            <span className="kv-template-icon">
              <Icon name="template" size={18} />
            </span>
            <div className="kv-template-text">
              <strong>{template.name}</strong>
              <p>
                {renderTemplate(template.content, DEFAULT_SAMPLE_VARS)}
              </p>
              <span className="kv-template-vars">
                {(template.content.match(/\{\{[a-z_]+\}\}/g) ?? []).map((token) => (
                  <code key={token}>{token}</code>
                ))}
              </span>
            </div>
            <Icon name="chevronRight" size={16} />
          </article>
        ))}

        {filtered.length === 0 ? (
          <KEmptyState
            icon="template"
            title="Nenhum template encontrado"
            subtitle="Tente outro termo ou crie um novo modelo de mensagem."
            action={
              <KButton variant="primary" size="sm" icon="plus" onClick={() => openEditor()}>
                Novo Modelo
              </KButton>
            }
          />
        ) : null}
      </div>

      <KButton variant="primary" full icon="plus" onClick={() => openEditor()}>
        Novo Modelo
      </KButton>

      {/* ---------- Editor de template (mockup 11) ---------- */}
      <KDetailSheet
        open={editor !== null}
        onClose={() => setEditor(null)}
        eyebrow="Editor de Template"
        title={editor?.id ? 'Editar Modelo' : 'Novo Modelo'}
      >
        {editor ? (
          <form
            className="kv-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <label className="kv-field">
              <span>Nome do template</span>
              <input
                className="kv-input"
                value={editor.name}
                onChange={(event) => {
                  setEditor({ ...editor, name: event.target.value });
                  setErrors({ ...errors, name: '' });
                }}
                placeholder="Cobrança Semanal (Sábado)"
                aria-invalid={errors.name ? true : undefined}
              />
              {errors.name ? <small className="kv-field-error">{errors.name}</small> : null}
            </label>

            <label className="kv-field">
              <span>Conteúdo da mensagem</span>
              <textarea
                ref={contentRef}
                className="kv-input kv-textarea"
                rows={6}
                value={editor.content}
                onChange={(event) => {
                  setEditor({ ...editor, content: event.target.value });
                  setErrors({ ...errors, content: '' });
                }}
                placeholder="Olá {{nome_motorista}}, o fechamento do veículo {{placa}} vence hoje. Valor: {{valor_pix}}."
                aria-invalid={errors.content ? true : undefined}
              />
              {errors.content ? (
                <small className="kv-field-error">{errors.content}</small>
              ) : null}
            </label>

            <div className="kv-var-block">
              <span className="kv-field-label">Inserir variável</span>
              <div className="kv-var-chips">
                {TEMPLATE_VARIABLES.map((variable) => (
                  <button
                    key={variable.key}
                    type="button"
                    className="kv-var-chip"
                    onClick={() => insertVariable(variable.key)}
                    title={`Inserir ${variable.label}`}
                  >
                    {`{{${variable.key}}}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="kv-preview-block">
              <span className="kv-field-label">Prévia (WhatsApp)</span>
              <div className="kv-wa-preview">
                <div className="kv-wa-preview-bubble">
                  {previewText ? (
                    <p>{previewText}</p>
                  ) : (
                    <p className="kv-preview-empty">
                      Digite a mensagem e veja aqui a prévia com os dados de exemplo.
                    </p>
                  )}
                  <small>
                    {new Intl.DateTimeFormat('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date())}{' '}
                    ✓✓
                  </small>
                </div>
              </div>
              <small className="kv-field-hint">
                Variáveis de exemplo: João Silva • ABC-1D23 • R$ 1.150,00
              </small>
            </div>

            <div className="kv-form-actions kv-form-actions-wrap">
              {editor.id ? (
                <KButton
                  variant="ghost"
                  icon="trash"
                  onClick={() => {
                    const target = state.templates.find((item) => item.id === editor.id);
                    if (target) setConfirmDelete(target);
                  }}
                >
                  Excluir
                </KButton>
              ) : null}
              <KButton variant="ghost" onClick={() => setEditor(null)}>
                Cancelar
              </KButton>
              <KButton variant="primary" type="submit" icon="check">
                Salvar Modelo
              </KButton>
            </div>
          </form>
        ) : null}
      </KDetailSheet>

      <KConfirmModal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        danger
        icon="trash"
        title={`Excluir “${confirmDelete?.name ?? ''}”?`}
        confirmLabel="Excluir modelo"
        message="O template deixa de aparecer nas ações rápidas do WhatsApp. As conversas existentes não são alteradas."
        onConfirm={() => {
          if (!confirmDelete) return;
          dispatch({ type: 'DELETE_TEMPLATE', id: confirmDelete.id });
          notify(`Modelo “${confirmDelete.name}” excluído.`);
          setConfirmDelete(null);
          setEditor(null);
        }}
      />
    </div>
  );
}
