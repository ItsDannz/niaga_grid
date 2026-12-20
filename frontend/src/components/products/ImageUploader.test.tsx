

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ImageUploader, type UploaderItem } from './ImageUploader';

function item(index: number, status: UploaderItem['status'] = 'done'): UploaderItem {
  return {
    key: `g-${index}`,
    previewUrl: '',
    alt: `Gambar ${index}`,
    status,
    error: status === 'error' ? 'Format gambar tidak didukung. Gunakan JPEG, PNG, atau WebP.' : undefined,
  };
}

describe('ImageUploader', () => {
  it('memilih file melalui tombol Tambah Gambar', async () => {
    const onFilesSelected = jest.fn();
    const { container } = render(
      <ImageUploader id="upload" items={[]} onFilesSelected={onFilesSelected} onRemove={jest.fn()} />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['image'], 'foto.png', { type: 'image/png' });

    await userEvent.upload(input, file);

    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });

  it('menonaktifkan tombol dan menjelaskan batas saat 5 gambar tercapai', () => {
    render(
      <ImageUploader
        id="upload"
        items={Array.from({ length: 5 }, (_, index) => item(index))}
        onFilesSelected={jest.fn()}
        onRemove={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Tambah Gambar' })).toBeDisabled();
    expect(screen.getByText(/Batas gambar tercapai/)).toBeInTheDocument();
  });

  it('menampilkan error per gambar', () => {
    render(
      <ImageUploader id="upload" items={[item(1, 'error')]} onFilesSelected={jest.fn()} onRemove={jest.fn()} />,
    );

    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Format gambar tidak didukung');
  });
});
