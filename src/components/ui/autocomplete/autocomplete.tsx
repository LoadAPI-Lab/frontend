import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';

import { controlBase } from '@/components/ui/field/control-styles';
import { cn } from '@/lib/cn';

function Input({ className, ...props }: BaseAutocomplete.Input.Props) {
    return (
        <BaseAutocomplete.Input
            className={cn(controlBase, 'h-9 px-2.75', className)}
            {...props}
        />
    );
}

function Popup({ className, children, ...props }: BaseAutocomplete.List.Props) {
    return (
        <BaseAutocomplete.Portal>
            <BaseAutocomplete.Positioner
                sideOffset={6}
                align="start"
                className="z-50 outline-none"
            >
                <BaseAutocomplete.Popup
                    className={cn(
                        'min-w-(--anchor-width) rounded-lg border border-border-strong bg-surface-raised p-1 shadow-xl shadow-black/40',
                        'origin-(--transform-origin) transition-[opacity,transform] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0',
                        'data-empty:hidden',
                    )}
                >
                    <BaseAutocomplete.List
                        className={cn('max-h-72 overflow-y-auto outline-none', className)}
                        {...props}
                    >
                        {children}
                    </BaseAutocomplete.List>
                </BaseAutocomplete.Popup>
            </BaseAutocomplete.Positioner>
        </BaseAutocomplete.Portal>
    );
}

function Item({ className, ...props }: BaseAutocomplete.Item.Props) {
    return (
        <BaseAutocomplete.Item
            className={cn(
                'text-md text-fg flex cursor-default items-center gap-3 rounded-md px-2 py-1.5 outline-none select-none',
                'data-highlighted:bg-surface-2 data-disabled:opacity-50',
                className,
            )}
            {...props}
        />
    );
}

export const Autocomplete = {
    Root: BaseAutocomplete.Root,
    Input,
    Popup,
    Item,
    Group: BaseAutocomplete.Group,
    GroupLabel: BaseAutocomplete.GroupLabel,
};
