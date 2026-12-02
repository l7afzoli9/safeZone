import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { validateAndFormatWhatsAppPhone } from '../../lib/emergency';
import type { SafetyContact } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

interface EmergencyContactsManagerProps {
  compact?: boolean;
}

export const EmergencyContactsManager: React.FC<EmergencyContactsManagerProps> = ({
  compact = false,
}) => {
  const { t } = useI18n();
  const { safetyContacts: contacts, setSafetyContacts: persist } = useApp();
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const parsed = validateAndFormatWhatsAppPhone(newPhone);
    if (!name) {
      setAddError(t('safetyStatus.contactNameRequired'));
      return;
    }
    if (!parsed.valid) {
      setAddError(t('safetyStatus.invalidPhoneError'));
      return;
    }
    setAddError(null);
    persist([...contacts, { id: `c_${Date.now().toString(36)}`, name, phone: parsed.e164 }]);
    setNewName('');
    setNewPhone('');
  };

  const startEdit = (contact: SafetyContact) => {
    setEditingId(contact.id);
    setEditName(contact.name);
    setEditPhone(contact.phone);
    setEditError(null);
  };

  const saveEdit = (id: string) => {
    const name = editName.trim();
    const parsed = validateAndFormatWhatsAppPhone(editPhone);
    if (!name) {
      setEditError(t('safetyStatus.contactNameRequired'));
      return;
    }
    if (!parsed.valid) {
      setEditError(t('safetyStatus.invalidPhoneError'));
      return;
    }
    setEditError(null);
    persist(contacts.map((c) => (c.id === id ? { ...c, name, phone: parsed.e164 } : c)));
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    persist(contacts.filter((c) => c.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditError(null);
    }
  };

  return (
    <Card className={compact ? 'flex flex-col gap-3 p-3.5' : 'flex flex-col gap-3.5'}>
      {contacts.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--bg-subtle)]/70 px-3 py-2.5 text-[0.8125rem] text-[var(--text-secondary)]">
          <UserPlus className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
          <span>{t('safetyStatus.noContactsHint')}</span>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {contacts.map((c) => {
            const isEditing = editingId === c.id;
            const initial = c.name.trim().charAt(0).toUpperCase() || '?';

            if (isEditing) {
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--primary)]/50 bg-[var(--bg-subtle)] p-2.5"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input
                      value={editName}
                      onChange={(e) => {
                        setEditName(e.target.value);
                        setEditError(null);
                      }}
                      placeholder={t('safetyStatus.contactNamePlaceholder')}
                      aria-label={t('safetyStatus.contactNamePlaceholder')}
                    />
                    <Input
                      value={editPhone}
                      onChange={(e) => {
                        setEditPhone(e.target.value);
                        setEditError(null);
                      }}
                      placeholder="+2126..."
                      aria-label={t('safetyStatus.contactPhonePlaceholder')}
                      dir="ltr"
                    />
                  </div>
                  {editError && (
                    <p role="alert" className="text-[0.75rem] font-semibold text-[var(--alert-soft-ink)]">
                      {editError}
                    </p>
                  )}
                  <div className="flex justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingId(null);
                        setEditError(null);
                      }}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('common.cancel')}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => saveEdit(c.id)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('common.save')}</span>
                    </Button>
                  </div>
                </div>
              );
            }

            const phoneCheck = validateAndFormatWhatsAppPhone(c.phone);

            return (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[0.8125rem] font-bold text-[var(--primary-soft-ink)]">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[0.875rem] font-bold text-[var(--text-primary)]">
                      {c.name}
                    </p>
                    <p dir="ltr" className="truncate text-[0.75rem] text-[var(--text-secondary)]">
                      {c.phone}
                    </p>
                    {!phoneCheck.valid && (
                      <p className="text-[0.6875rem] font-semibold text-[var(--alert-soft-ink)]">
                        {t('safetyStatus.invalidPhoneError')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    aria-label={t('safetyStatus.editContactAria', { name: c.name })}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--primary)] cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label={t('common.delete')}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--alert)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3" noValidate>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setAddError(null);
            }}
            placeholder={t('safetyStatus.contactNamePlaceholder')}
            aria-label={t('safetyStatus.contactNamePlaceholder')}
          />
          <Input
            value={newPhone}
            onChange={(e) => {
              setNewPhone(e.target.value);
              setAddError(null);
            }}
            placeholder="+2126..."
            aria-label={t('safetyStatus.contactPhonePlaceholder')}
            dir="ltr"
          />
          <Button type="submit" variant="primary" size="md" aria-label={t('safetyStatus.addContactBtn')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">{t('safetyStatus.addContactBtn')}</span>
          </Button>
        </div>
        {addError && (
          <p role="alert" className="text-[0.75rem] font-semibold text-[var(--alert-soft-ink)]">
            {addError}
          </p>
        )}
      </form>
    </Card>
  );
};
