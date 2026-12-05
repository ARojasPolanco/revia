'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getCachedPublicConfig, getPublicConfig, type PublicConfig } from '@/lib/config';

const PublicConfigContext = createContext<PublicConfig | null>(null);

export function PublicConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig | null>(getCachedPublicConfig);

  useEffect(() => {
    let active = true;

    void getPublicConfig()
      .then((value) => {
        if (active) {
          setConfig(value);
        }
      })
      .catch(() => {
        // Sin configuración pública las tarjetas muestran solo el precio del artículo.
      });

    return () => {
      active = false;
    };
  }, []);

  return <PublicConfigContext.Provider value={config}>{children}</PublicConfigContext.Provider>;
}

export function usePublicConfig(): PublicConfig | null {
  return useContext(PublicConfigContext);
}
