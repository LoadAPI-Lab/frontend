import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

const statusLabelVariants = cva(
    'inline-flex items-center gap-1.5 font-semibold whitespace-nowrap',
    {
        variants: {
            tone: {
                neutral: 'text-fg-muted',
                info: 'text-info',
                accent: 'text-accent',
                danger: 'text-danger',
            },
        },
        defaultVariants: { tone: 'neutral' },
    },
);

const dotVariants = cva('size-1.5 shrink-0 rounded-full', {
    variants: {
        tone: {
            neutral: 'bg-fg-muted',
            info: 'bg-info',
            accent: 'bg-accent',
            danger: 'bg-danger',
        },
    },
    defaultVariants: { tone: 'neutral' },
});

export type StatusTone = NonNullable<VariantProps<typeof statusLabelVariants>['tone']>;

export interface StatusLabelProps extends ComponentProps<'span'> {
    tone?: StatusTone;
    pulse?: boolean;
}

export function StatusLabel({
    tone,
    pulse = false,
    className,
    children,
    ...props
}: StatusLabelProps) {
    return (
        <span
            className={cn(statusLabelVariants({ tone }), className)}
            {...props}
        >
            <span
                aria-hidden
                className={cn(dotVariants({ tone }), pulse && 'motion-safe:animate-pulse')}
            />
            {children}
        </span>
    );
}
