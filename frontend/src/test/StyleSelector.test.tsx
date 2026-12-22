import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StyleSelector } from '../components/StyleSelector';
import { DEFAULT_STYLES } from '../utils/presets';

describe('StyleSelector', () => {
  it('renders all 10 styles and triggers selection', () => {
    const onSelect = vi.fn();
    render(<StyleSelector styles={DEFAULT_STYLES} selected="classic" onSelect={onSelect} />);

    const radios = screen.getAllByRole('radio');
    expect(radios.length).toBe(10);

    const matrixBtn = screen.getByRole('radio', { name: /matrix/i });
    fireEvent.click(matrixBtn);
    expect(onSelect).toHaveBeenCalledWith('matrix');
  });
});
