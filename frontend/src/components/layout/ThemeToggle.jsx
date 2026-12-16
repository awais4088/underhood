import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={`Switch to ${nextTheme} mode`}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  );
}
