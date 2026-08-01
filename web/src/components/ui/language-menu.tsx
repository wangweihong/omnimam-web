import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { UtilityToggle } from "./utility-toggle";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { LanguagePreference } from "@/i18n";

const options: Array<{ value: LanguagePreference; key: string }> = [
  { value: "system", key: "language.system" },
  { value: "zh-CN", key: "language.zh-CN" },
  { value: "en-US", key: "language.en-US" }
];
const languageSymbol = String.fromCodePoint(0x6587);
const chineseAbbreviation = String.fromCodePoint(0x4e2d);

export function LanguageMenu({ className }: { className?: string }) {
  const { t } = useTranslation("common");
  const { locale, preference, setPreference } = useLanguage();
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <UtilityToggle
              className={className}
              accessibleLabel={t("language.menu")}
              icon={languageSymbol}
              label={locale === "zh-CN" ? `${chineseAbbreviation} / EN` : `EN / ${chineseAbbreviation}`}
            />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>{t("language.menu")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="right" align="end" sideOffset={8} className="w-36">
        {options.map((option) => (
          <DropdownMenuItem key={option.value} onSelect={() => void setPreference(option.value)}>
            <span>{t(option.key)}</span>
            {preference === option.value ? <Check className="ml-auto" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
