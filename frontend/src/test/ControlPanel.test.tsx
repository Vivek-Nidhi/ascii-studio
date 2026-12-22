import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ControlPanel } from '../components/ControlPanel';
import { DEFAULT_IMAGE_SETTINGS, DEFAULT_STYLES } from '../utils/presets';

describe('ControlPanel', () => {
  it('updates width slider and calls reset', () => {
    const onUpdate = vi.fn();
    const onSelectStyle = vi.fn();
    const onReset = vi.fn();

    render(
      <ControlPanel
        styles={DEFAULT_STYLES}
        settings={DEFAULT_IMAGE_SETTINGS}
        onUpdate={onUpdate}
        onSelectStyle={onSelectStyle}
        onReset={onReset}
      />
    );

    const widthSlider = screen.getByLabelText(/ascii width/i);
    fireEvent.change(widthSlider, { target: { value: '140' } });
    expect(onUpdate).toHaveBeenCalledWith('width', 140);

    const resetBtn = screen.getByRole('button', { name: /reset/i });
    fireEvent.click(resetBtn);
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
