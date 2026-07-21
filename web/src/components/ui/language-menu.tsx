import { Check, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { LanguagePreference } from "@/i18n";

const options: Array<{ value: LanguagePreference; key: string }> = [
  { value: "system", key: "language.system" },
  { value: "zh-CN", key: "language.zh-CN" },
  { value: "en-US", key: "language.en-US" }
];

export function LanguageMenu() {
  const { t } = useTranslation("common");
  const { preference, setPreference } = useLanguage();
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="size-10 rounded-xl shadow-none" aria-label={t("language.menu")}>
              <Globe aria-hidden="true" />
            </Button>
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
