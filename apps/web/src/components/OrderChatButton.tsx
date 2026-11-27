'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { openOrderChat } from '@/lib/orders';

export function OrderChatButton({ orderId, label }: { orderId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openChat() {
    setBusy(true);
    setError(null);

    try {
      const { conversationId } = await openOrderChat(orderId);
      router.push(`/chat/${conversationId}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo abrir el chat.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-teal-700 px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-60"
        type="button"
        disabled={busy}
        onClick={() => void openChat()}
      >
        <MessageSquare
          aria-hidden="true"
          className="pointer-events-none"
          size={15}
          strokeWidth={1.75}
        />
        {busy ? 'Abriendo chat…' : label}
      </button>
      {error ? <p className="text-[11px] text-red-700">{error}</p> : null}
    </div>
  );
}
