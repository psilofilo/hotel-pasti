'use client';
import { useState } from 'react';

/** Campo foto: ridimensiona le immagini grandi prima dell'invio (max 1400 px) */
export default function ImageField({ name = 'image' }: { name?: string }) {
  const [info, setInfo] = useState('');

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const f = input.files?.[0];
    if (!f) { setInfo(''); return; }
    if (!f.type.startsWith('image/')) { setInfo('Scegli un file immagine.'); input.value = ''; return; }
    try {
      const bmp = await createImageBitmap(f);
      const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
      const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.85));
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'evento.jpg', { type: 'image/jpeg' }));
      input.files = dt.files;
      setInfo(`Immagine pronta (${Math.round(blob.size / 1024)} KB).`);
    } catch {
      if (f.size > 4_000_000) { setInfo('Immagine troppo grande (max 4 MB).'); input.value = ''; }
      else setInfo('');
    }
  }
  return (
    <div>
      <input type="file" name={name} accept="image/*" onChange={onChange} className="input" />
      {info && <p className="mt-1 text-sm text-navy/70">{info}</p>}
    </div>
  );
}
