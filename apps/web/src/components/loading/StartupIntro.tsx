'use client';

import { useEffect, useState } from 'react';
import { PersonalizingLoader } from './PersonalizingLoader';
import { isIntroDocumentFresh } from '@/lib/introSession';
import { startDatabaseWarmup } from '@/lib/dbWake';

const FADE_MS = 500;
const INTRO_COOKIE_MAX_AGE_S = 15 * 60;

export function StartupIntro({ initialActive }: { initialActive: boolean }) {
  const [active, setActive] = useState(initialActive && isIntroDocumentFresh());
  const [dbSettled, setDbSettled] = useState(false);
  const [coreEnded, setCoreEnded] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }

    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `rebia_intro=1; path=/; max-age=${INTRO_COOKIE_MAX_AGE_S}; SameSite=Lax${secure}`;
  }, [active]);

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;

    void startDatabaseWarmup().then(() => {
      if (!cancelled) {
        setDbSettled(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [active]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [active]);

  useEffect(() => {
    if (active && coreEnded && dbSettled && !closing) {
      setClosing(true);
    }
  }, [active, closing, coreEnded, dbSettled]);

  useEffect(() => {
    if (!closing) {
      return;
    }

    const timer = window.setTimeout(() => setActive(false), FADE_MS);

    return () => window.clearTimeout(timer);
  }, [closing]);

  if (!active) {
    return null;
  }

  return (
    <div
      aria-busy="true"
      className={`fixed inset-0 z-[100] bg-paper transition-opacity duration-500 ${
        closing ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <PersonalizingLoader onCoreEnd={() => setCoreEnded(true)} showCopy={!dbSettled} />
    </div>
  );
}
