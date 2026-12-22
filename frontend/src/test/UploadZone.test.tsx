import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UploadZone } from '../components/UploadZone';
import { validateImageFile } from '../utils/fileValidation';

describe('UploadZone', () => {
  it('accepts valid uploaded image and calls onFileSelected', () => {
    const onSelect = vi.fn();
    render(
      <UploadZone
        mode="image"
        accept=".png,.jpg"
        maxSizeLabel="15 MB"
        formatsLabel="PNG, JPG"
        currentFile={null}
        onFileSelected={onSelect}
        validateFile={validateImageFile}
      />
    );

    const input = screen.getByTestId('upload-input');
    const file = new File([new Uint8Array(100)], 'sample.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(file);
  });

  it('shows validation error for invalid file', () => {
    const onSelect = vi.fn();
    render(
      <UploadZone
        mode="image"
        accept=".png,.jpg"
        maxSizeLabel="15 MB"
        formatsLabel="PNG, JPG"
        currentFile={null}
        onFileSelected={onSelect}
        validateFile={validateImageFile}
      />
    );

    const input = screen.getByTestId('upload-input');
    const badFile = new File(['abc'], 'script.exe', { type: 'application/octet-stream' });
    fireEvent.change(input, { target: { files: [badFile] } });

    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/unsupported/i);
  });
});
