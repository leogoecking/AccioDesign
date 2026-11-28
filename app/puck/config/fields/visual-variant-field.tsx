import { useId } from "react";
import type { CustomField } from "@puckeditor/core";
import {
  getVisualVariantDefinition,
  getVisualVariantOptions,
  resolveVisualVariant,
  type ComponentVisualVariant,
  type VariantSupportedComponent,
} from "~/puck/components/visual-variants";

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-600 disabled:opacity-60";

export function VisualVariantSelector<T extends VariantSupportedComponent>({
  component,
  value,
  onChange,
  readOnly,
  label = "Estilo visual",
}: {
  component: T;
  value: ComponentVisualVariant<T> | undefined;
  onChange: (value: ComponentVisualVariant<T>) => void;
  readOnly?: boolean;
  label?: string;
}) {
  const id = useId();
  const options = getVisualVariantOptions(component);
  const resolved = resolveVisualVariant(component, value);
  const current = getVisualVariantDefinition(component, resolved);

  return (
    <div className="space-y-1.5 text-xs">
      <label htmlFor={id} className="block font-medium text-zinc-700">
        {label}
      </label>
      <select
        id={id}
        data-testid="visual-variant-select"
        aria-label={label}
        className={SELECT_CLASS}
        value={resolved}
        disabled={readOnly}
        onChange={(event) => {
          const next = resolveVisualVariant(
            component,
            event.currentTarget.value
          );
          onChange(next);
        }}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <p
        data-testid="visual-variant-description"
        className="text-[11px] leading-relaxed text-zinc-500"
      >
        {current.description}
      </p>
    </div>
  );
}

export function createVisualVariantField<
  T extends VariantSupportedComponent,
>(
  component: T,
  label = "Estilo visual"
): CustomField<ComponentVisualVariant<T> | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly }) => (
      <VisualVariantSelector
        component={component}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        label={label}
      />
    ),
  };
}
