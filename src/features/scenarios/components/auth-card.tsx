import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthEditor } from '@/components/shared/auth-editor';
import { Card, CardTitle } from '@/components/ui/card';
import { GENERATORS, generatorNames, generatorToken } from '@/lib/placeholders';
import type { AuthConfig } from '@/lib/request-draft';

import type { AuthIssue } from '../scenario-checks';

export interface AuthCardProps {
    auth: AuthConfig;
    onChange: (auth: AuthConfig) => void;
    issues: AuthIssue[];
    variables: readonly string[];
}

function AuthIssueText({ issue }: { issue: AuthIssue }) {
    const { t } = useTranslation();
    switch (issue.kind) {
        case 'authToken': {
            return t('scenarios.auth.issues.authToken');
        }
        case 'authKeyName': {
            return t('scenarios.auth.issues.authKeyName');
        }
        case 'authVariable': {
            return t('scenarios.auth.issues.authVariable', { name: `{{${issue.name}}}` });
        }
        default: {
            return t('scenarios.auth.issues.authGenerator', {
                token: `{{$${issue.name}}}`,
                known: GENERATORS.map(generatorToken).join(', '),
            });
        }
    }
}

export function AuthCard({ auth, onChange, issues, variables }: AuthCardProps) {
    const { t } = useTranslation();
    const titleId = useId();

    return (
        <Card
            aria-labelledby={titleId}
            className="flex flex-col gap-3"
        >
            <div className="flex flex-col gap-1">
                <CardTitle
                    id={titleId}
                    className="text-md"
                >
                    {t('scenarios.auth.title')}
                </CardTitle>
                <p className="text-fg-muted text-base">
                    {t('scenarios.auth.hint', { example: '{{token}}' })}
                </p>
            </div>
            <AuthEditor
                auth={auth}
                onChange={onChange}
                variables={[...variables, ...generatorNames]}
            />
            {issues.length > 0 ? (
                <ul className="flex flex-col gap-1">
                    {issues.map((issue) => (
                        <li
                            key={JSON.stringify(issue)}
                            className="text-danger flex items-start gap-1.5 text-base"
                        >
                            <CircleAlert
                                aria-hidden
                                className="mt-0.5 size-3.5 shrink-0"
                            />
                            <span>
                                <AuthIssueText issue={issue} />
                            </span>
                        </li>
                    ))}
                </ul>
            ) : null}
        </Card>
    );
}
