"use client";

import { useState, useEffect, useCallback } from "react";

const COOKIE_NAME = "luxiumdb-root";

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function useRootFolder() {
  const [rootFolderId, setRootFolderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = getCookie(COOKIE_NAME);
    setRootFolderId(stored);
    setIsLoading(false);
  }, []);

  const setRoot = useCallback((id: string) => {
    setRootFolderId(id);
    // Cookie is set by the API response, but also store in client state
  }, []);

  return {
    rootFolderId,
    isConfigured: !!rootFolderId,
    isLoading,
    setRoot,
  };
}

/**
 * Get headers that include the root folder ID for API requests.
 */
export function getRootHeaders(): HeadersInit {
  const rootId = getCookie(COOKIE_NAME);
  if (!rootId) return {};
  return { "X-Root-Folder-Id": rootId };
}
