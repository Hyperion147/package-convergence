import React, { useId, useState } from "react";
import { OklchColor } from "../../types";
import { convertHexToOklch, convertOklchToHex, formatOklch } from "../../utils/color";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/primitives";

export const MUTED_TEXT = "#a1a1aa";
export const MONO: React.CSSProperties = { fontFamily: "monospace", fontSize: "12px" };

export const columns = (count: number, gap = "10px"): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
  gap,
});

export const stack = (gap = "12px"): React.CSSProperties => ({
  display: "flex",
  flexDirection: "column",
  gap,
});

export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card style={{ backgroundColor: "#101114" }}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent style={stack()}>{children}</CardContent>
    </Card>
  );
}

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: "10px",
        borderRadius: "8px",
        border: "1px solid rgba(255,255,255,0.07)",
        backgroundColor: "rgba(0,0,0,0.16)",
      }}
    >
      <div style={{ fontSize: "11px", color: MUTED_TEXT }}>{label}</div>
      <div style={{ marginTop: "4px", fontSize: "15px", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" style={{ fontSize: "12px", color: "#fca5a5" }}>
      {children}
    </div>
  );
}

export function SelectField({
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * A text input that keeps what the user typed until blur, so half-finished
 * values are neither rejected nor reformatted. `onCommit` returns false when
 * the text is not usable yet.
 */
export function DraftInput({
  value,
  onCommit,
  style,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onBlur"> & {
  value: string;
  onCommit: (value: string) => boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  return (
    <Input
      {...props}
      value={draft ?? value}
      aria-invalid={invalid}
      onChange={(event) => {
        setDraft(event.target.value);
        setInvalid(!onCommit(event.target.value));
      }}
      onBlur={() => {
        setDraft(null);
        setInvalid(false);
      }}
      style={{ ...style, ...(invalid && { borderColor: "rgba(239,68,68,0.6)" }) }}
    />
  );
}

/** A swatch that opens the native color picker. Alpha is kept when picking. */
export function ColorSwatch({
  label,
  color,
  onChange,
}: {
  label: string;
  color: OklchColor;
  onChange: (color: OklchColor) => void;
}) {
  return (
    <div
      style={{
        width: "42px",
        height: "36px",
        borderRadius: "8px",
        border: "1px solid rgba(255,255,255,0.10)",
        backgroundColor: formatOklch(color),
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <input
        type="color"
        aria-label={label}
        value={convertOklchToHex(color)}
        onChange={(event) => {
          const picked = convertHexToOklch(event.target.value);
          onChange(color.a === undefined ? picked : { ...picked, a: color.a });
        }}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          width: "100%",
          height: "100%",
          cursor: "pointer",
        }}
      />
    </div>
  );
}
