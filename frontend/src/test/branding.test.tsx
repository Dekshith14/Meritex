import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

describe('Meritex BrandLogo', () => {
  it('renders light and dark auto variants with official SVG paths', () => {
    const { container } = render(<BrandLogo variant="auto" size="md" />);
    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', '/brand/meritex-soft-mint-dark-on-color.svg');
    expect(images[1]).toHaveAttribute('src', '/brand/meritex-soft-mint-color-on-dark.svg');
  });

  it('renders explicit light, dark, icon, and symbol variants', () => {
    const { rerender, container } = render(<BrandLogo variant="light" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/brand/meritex-soft-mint-dark-on-color.svg');

    rerender(<BrandLogo variant="dark" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/brand/meritex-soft-mint-color-on-dark.svg');

    rerender(<BrandLogo variant="icon" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/brand/meritex-app-icon-mint.svg');

    rerender(<BrandLogo variant="symbol" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/brand/meritex-symbol-on-mint.svg');
  });
});

describe('Meritex ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.removeAttribute('toggle-theme');
  });

  it('toggles between light and dark mode and persists preference', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: /switch to dark theme/i });

    expect(document.documentElement.classList.contains('light')).toBe(true);

    fireEvent.click(button);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('toggle-theme')).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: /switch to light theme/i }));

    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
