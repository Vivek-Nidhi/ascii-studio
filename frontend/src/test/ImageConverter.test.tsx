import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ImageConverter } from '../pages/ImageConverter';

vi.mock('../services/api', () => ({
  fetchStyles: vi.fn().mockResolvedValue([]),
  fetchHealth: vi.fn().mockResolvedValue(null),
  extractApiErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'API error'),
}));

const mockConvert = vi.fn();
const mockExport = vi.fn();

vi.mock('../services/imageService', () => ({
  convertImage: (...args: unknown[]) => mockConvert(...args),
  exportImage: (...args: unknown[]) => mockExport(...args),
}));

describe('ImageConverter workflow', () => {
  beforeEach(() => {
    mockConvert.mockReset();
    mockExport.mockReset();
  });

  it('uploads an image, displays converted ASCII output, and exports', async () => {
    mockConvert.mockResolvedValue({
      ascii_text: '@@@###\n***+++',
      rendered_image_base64: 'iVBORw0KGgo=',
      color_matrix_sample: null,
      foreground_color: '#F5F5F5',
      background_color: '#08090D',
      uses_source_color: false,
      metadata: {
        original_width: 100,
        original_height: 80,
        original_format: 'PNG',
        ascii_cols: 6,
        ascii_rows: 2,
        rendered_width: 120,
        rendered_height: 60,
        style: 'classic',
        character_ramp: ' .:-=+*#%@',
        processing_ms: 12.4,
      },
    });
    mockExport.mockResolvedValue({
      blob: new Blob(['@@@###'], { type: 'text/plain' }),
      filename: 'test-classic.txt',
    });

    render(
      <MemoryRouter>
        <ImageConverter />
      </MemoryRouter>
    );

    const input = screen.getByTestId('upload-input');
    const file = new File([new Uint8Array(64)], 'test.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(mockConvert).toHaveBeenCalled(), { timeout: 2000 });
    expect(await screen.findByText(/6×2/)).toBeInTheDocument();

    const exportBtn = screen.getByRole('button', { name: /export txt/i });
    fireEvent.click(exportBtn);
    await waitFor(() => expect(mockExport).toHaveBeenCalledTimes(1));
  });

  it('displays API error when conversion fails', async () => {
    mockConvert.mockRejectedValue(new Error('Backend unavailable'));

    render(
      <MemoryRouter>
        <ImageConverter />
      </MemoryRouter>
    );

    const input = screen.getByTestId('upload-input');
    const file = new File([new Uint8Array(64)], 'fail.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Backend unavailable');
  });
});
