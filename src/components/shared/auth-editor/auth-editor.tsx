import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { VariableInput } from '@/components/shared/variable-input';
import { Field } from '@/components/ui/field';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SecretInput } from '@/components/ui/secret-input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
    type ApiKeyLocation,
    type AuthConfig,
    type AuthKind,
    emptyAuth,
} from '@/lib/request-draft';

export interface AuthEditorProps {
    auth: AuthConfig;
    onChange: (auth: AuthConfig) => void;
    readOnly?: boolean;
    variables?: readonly string[];
}

const KINDS: AuthKind[] = ['none', 'bearer', 'basic', 'apiKey'];
const LOCATIONS: ApiKeyLocation[] = ['header', 'query'];

interface TextFieldProps {
    value: string;
    onValueChange: (value: string) => void;
    readOnly: boolean;
    variables?: readonly string[];
    placeholder?: string;
    mono?: boolean;
}

function TextField({
    value,
    onValueChange,
    readOnly,
    variables,
    placeholder,
    mono,
}: TextFieldProps) {
    if (variables) {
        return (
            <VariableInput
                value={value}
                onValueChange={onValueChange}
                variables={variables}
                readOnly={readOnly}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                className={mono ? 'font-mono' : undefined}
            />
        );
    }
    return (
        <Input
            value={value}
            readOnly={readOnly}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            className={mono ? 'font-mono' : undefined}
            onValueChange={onValueChange}
        />
    );
}

function SecretField({
    value,
    onValueChange,
    readOnly,
    variables,
}: Omit<TextFieldProps, 'placeholder' | 'mono'>) {
    const { t } = useTranslation();
    const [visible, setVisible] = useState(false);
    if (!variables) {
        return (
            <SecretInput
                value={value}
                readOnly={readOnly}
                onValueChange={onValueChange}
            />
        );
    }
    return (
        <div className="relative">
            <VariableInput
                type={visible ? 'text' : 'password'}
                value={value}
                onValueChange={onValueChange}
                variables={variables}
                readOnly={readOnly}
                autoComplete="off"
                spellCheck={false}
                className="pr-9 font-mono"
            />
            <IconButton
                variant="ghost"
                aria-label={visible ? t('secretInput.hide') : t('secretInput.show')}
                aria-pressed={visible}
                className="absolute top-1/2 right-1.5 -translate-y-1/2"
                onClick={() => setVisible((shown) => !shown)}
            >
                {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </IconButton>
        </div>
    );
}

function AuthFields({ auth, onChange, readOnly = false, variables }: AuthEditorProps) {
    const { t } = useTranslation();
    if (auth.kind === 'bearer') {
        return (
            <Field.Root>
                <Field.Label>{t('requestAuth.token')}</Field.Label>
                <SecretField
                    value={auth.token}
                    readOnly={readOnly}
                    variables={variables}
                    onValueChange={(token) => onChange({ ...auth, token })}
                />
            </Field.Root>
        );
    }
    if (auth.kind === 'basic') {
        return (
            <div className="grid gap-3 @md:grid-cols-2">
                <Field.Root>
                    <Field.Label>{t('requestAuth.username')}</Field.Label>
                    <TextField
                        value={auth.username}
                        readOnly={readOnly}
                        variables={variables}
                        onValueChange={(username) => onChange({ ...auth, username })}
                    />
                </Field.Root>
                <Field.Root>
                    <Field.Label>{t('requestAuth.password')}</Field.Label>
                    <SecretField
                        value={auth.password}
                        readOnly={readOnly}
                        variables={variables}
                        onValueChange={(password) => onChange({ ...auth, password })}
                    />
                </Field.Root>
            </div>
        );
    }
    if (auth.kind === 'apiKey') {
        return (
            <div className="flex flex-col gap-3">
                <div className="grid gap-3 @md:grid-cols-2">
                    <Field.Root>
                        <Field.Label>{t('requestAuth.keyName')}</Field.Label>
                        <TextField
                            value={auth.name}
                            readOnly={readOnly}
                            placeholder="X-API-Key"
                            mono
                            onValueChange={(name) => onChange({ ...auth, name })}
                        />
                    </Field.Root>
                    <Field.Root>
                        <Field.Label>{t('requestAuth.keyValue')}</Field.Label>
                        <SecretField
                            value={auth.value}
                            readOnly={readOnly}
                            variables={variables}
                            onValueChange={(value) => onChange({ ...auth, value })}
                        />
                    </Field.Root>
                </div>
                <SegmentedControl.Root<ApiKeyLocation>
                    aria-label={t('requestAuth.addTo')}
                    value={auth.location}
                    disabled={readOnly}
                    onValueChange={(location) => onChange({ ...auth, location })}
                    className="self-start"
                >
                    {LOCATIONS.map((location) => (
                        <SegmentedControl.Item
                            key={location}
                            value={location}
                        >
                            {t(`requestAuth.locations.${location}`)}
                        </SegmentedControl.Item>
                    ))}
                </SegmentedControl.Root>
            </div>
        );
    }
    return <p className="text-fg-muted text-base">{t('requestAuth.noneHint')}</p>;
}

export function AuthEditor({ auth, onChange, readOnly = false, variables }: AuthEditorProps) {
    const { t } = useTranslation();
    return (
        <div className="@container flex flex-col gap-4">
            <SegmentedControl.Root<AuthKind>
                aria-label={t('requestAuth.type')}
                value={auth.kind}
                disabled={readOnly}
                onValueChange={(kind) => onChange(emptyAuth(kind))}
                className="self-start"
            >
                {KINDS.map((kind) => (
                    <SegmentedControl.Item
                        key={kind}
                        value={kind}
                        className="whitespace-nowrap @max-md:px-2"
                    >
                        {t(`requestAuth.kinds.${kind}`)}
                    </SegmentedControl.Item>
                ))}
            </SegmentedControl.Root>
            <AuthFields
                auth={auth}
                onChange={onChange}
                readOnly={readOnly}
                variables={variables}
            />
        </div>
    );
}
