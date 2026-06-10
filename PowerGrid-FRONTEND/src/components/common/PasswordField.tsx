import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordFieldProps = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  className?: string;
  inputClassName?: string;
};

export function PasswordField({
  id,
  name,
  value,
  onChange,
  placeholder = "Enter password",
  required,
  autoComplete = "off",
  className = "",
  inputClassName = "",
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        className={
          inputClassName ||
          "h-9 w-full rounded-lg border border-gray-200/60 bg-transparent py-0 pl-3 pr-10 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-[#bfd8ef]/40"
        }
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-blue-100 transition hover:bg-white/10 hover:text-white"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
