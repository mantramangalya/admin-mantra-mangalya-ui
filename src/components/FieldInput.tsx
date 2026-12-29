import { useId, type ReactNode } from 'react';
import { typeDate } from '../lib/records';
import type { Field } from '../lib/tabs';

interface Props {
  field: Field;
  value: string;
  error?: string;
  /** Other values already used in the sheet, offered in a choice. */
  extra?: string[];
  /** The sheet has no column for this field. */
  missing: boolean;
  onChange: (value: string) => void;
  /** Drawn instead of the usual control. Receives the id for the label. */
  custom?: (id: string) => ReactNode;
}

export function FieldInput({ field, value, error, extra = [], missing, onChange, custom }: Props) {
  const id = useId();
  const note = error || field.hint;
  const shared = {
    id,
    value,
    className: 'input',
    'aria-invalid': !!error,
    'aria-describedby': note ? `${id}h` : undefined,
  };
  const change = (event: { target: { value: string } }) => onChange(event.target.value);

  function control() {
    if (missing) return <input id={id} className="input opacity-60" disabled value="" />;
    if (custom) return custom(id);
    switch (field.kind) {
      case 'long':
        return <textarea {...shared} rows={field.rows ?? 4} onChange={change} />;
      case 'yn':
        return (
          <select {...shared} onChange={change}>
            <option value="">Not set</option>
            <option value="Y">Yes</option>
            <option value="N">No</option>
          </select>
        );
      case 'choice': {
        const options = [
          ...new Set([...(field.options ?? []), ...(field.start ? [] : extra), value]),
        ];
        return (
          <select {...shared} value={value || field.start || ''} onChange={change}>
            {!field.start && <option value="">Not set</option>}
            {options.filter(Boolean).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        );
      }
      case 'date':
        return (
          <input
            {...shared}
            inputMode="numeric"
            placeholder="DD/MM/YYYY"
            maxLength={10}
            onChange={(event) => onChange(typeDate(event.target.value, value))}
          />
        );
      default:
        return (
          <input
            {...shared}
            type={field.kind === 'email' ? 'email' : field.kind === 'phone' ? 'tel' : 'text'}
            inputMode={field.kind === 'count' ? 'numeric' : undefined}
            autoComplete="off"
            onChange={change}
          />
        );
    }
  }

  return (
    <div className={field.kind === 'long' || field.kind === 'photo' ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {field.label ?? field.name}
        {field.required && <span className="text-kumkum"> *</span>}
      </label>
      {control()}
      {missing ? (
        <p className="mt-1 text-sm text-mute">
          Add the heading "{field.name}" to this tab in your sheet, then refresh.
        </p>
      ) : (
        note && (
          <p
            id={`${id}h`}
            className={`mt-1 text-sm ${error ? 'font-medium text-kumkum' : 'text-mute'}`}
          >
            {note}
          </p>
        )
      )}
    </div>
  );
}
