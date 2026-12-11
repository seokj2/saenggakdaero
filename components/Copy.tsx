'use client';
import { useState } from 'react';

export default function Copy({ text, label = '복사', onCopy }: { text: string; label?: string; onCopy?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => {
      navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }).catch(() => {});
      onCopy?.();
    }}>{done ? '복사했어요' : label}</button>
  );
}
