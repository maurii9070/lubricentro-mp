import { useRef, useState } from 'react';

import { cn } from 'cn';

import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';

interface CurrencyInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(Math.max(value, 0));
}

function toEditable(value: number): string {
  return String(Math.max(value, 0)).replace('.', ',');
}

function roundToCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseCurrency(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, '');
  if (!cleaned) {
    return null;
  }

  let normalized: string;
  const commaIndex = cleaned.indexOf(',');
  if (commaIndex >= 0) {
    const integerPart = cleaned.slice(0, commaIndex).replace(/[.,]/g, '');
    const decimalPart = cleaned.slice(commaIndex + 1).replace(/\D/g, '');
    normalized = decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
  } else {
    const dotParts = cleaned.split('.');
    const isDecimalDot =
      dotParts.length === 2 && dotParts[1].length > 0 && dotParts[1].length <= 2;
    normalized = isDecimalDot ? cleaned : cleaned.replace(/\./g, '');
  }

  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

export function CurrencyInput({
  id,
  value,
  onChange,
  ariaLabel,
  ariaInvalid,
  placeholder,
  className,
  disabled,
}: CurrencyInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const justFocusedRef = useRef(false);

  return (
    <InputGroup className={cn('h-8', className)}>
      <InputGroupAddon align="inline-start" className="text-foreground/60">
        $
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={draft ?? formatCurrency(value)}
        onFocus={(event) => {
          justFocusedRef.current = true;
          setDraft(toEditable(value));
          event.currentTarget.select();
        }}
        onMouseUp={(event) => {
          if (justFocusedRef.current) {
            event.preventDefault();
            justFocusedRef.current = false;
          }
        }}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          onChange(roundToCents(parseCurrency(raw) ?? 0));
        }}
        onBlur={() => {
          if (draft === null) {
            return;
          }
          const parsed = roundToCents(parseCurrency(draft) ?? 0);
          setDraft(null);
          if (parsed !== value) {
            onChange(parsed);
          }
        }}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        placeholder={placeholder}
        disabled={disabled}
        className="text-right font-medium tabular-nums"
      />
    </InputGroup>
  );
}
