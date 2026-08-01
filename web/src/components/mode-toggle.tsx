import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UtilityToggle } from "@/components/ui/utility-toggle";
import { type Theme, useTheme } from "@/components/theme-provider";

const options: Array<{ value: Theme; key: string; icon: typeof Sun }> = [
  { value: "light", key: "theme.light", icon: Sun },
  { value: "dark", key: "theme.dark", icon: Moon },
  { value: "system", key: "theme.system", icon: Monitor }
];

interface ModeToggleProps {
  className?: string;
}

export function ModeToggle({ className }: ModeToggleProps) {
  const { t } = useTranslation("common");
  const { theme, setTheme } = useTheme();
  const ActiveIcon = options.find((option) => option.value === theme)?.icon ?? Sun;
  const nextThemeLabel = theme === "dark" ? t("theme.light") : t("theme.dark");

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <UtilityToggle
              className={className}
              accessibleLabel={t("theme.menu")}
              icon={<ActiveIcon />}
              label={nextThemeLabel}
            />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>{t("theme.menu")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="right" align="end" sideOffset={8} className="w-36">
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <DropdownMenuItem key={option.value} onSelect={() => setTheme(option.value)}>
              <Icon aria-hidden="true" />
              <span>{t(option.key)}</span>
              {theme === option.value ? <Check className="ml-auto" aria-hidden="true" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
