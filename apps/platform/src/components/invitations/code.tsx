"use client";

import { useEffect, useState } from "react";

export function InvitationCode({ code, expiresAt, label }: { code: string; expiresAt: string; label: string }) {
  const [expiredCode, setExpiredCode] = useState<string>();
  useEffect(() => {
    const timer = window.setTimeout(() => setExpiredCode(code), Math.max(0, Date.parse(expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [code, expiresAt]);

  return expiredCode === code
    ? <>This invitation code has expired.</>
    : <>{label} <code>{code}</code></>;
}
