import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from '../PasswordInput';

describe('PasswordInput', () => {
  it('muestra y oculta la contraseña con el botón de ojo', async () => {
    const user = userEvent.setup();

    render(
      <PasswordInput
        autoComplete="current-password"
        className="input"
        label="Contraseña"
        onChange={vi.fn()}
        value="revia12345"
      />
    );

    const input = screen.getByLabelText('Contraseña');

    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});
