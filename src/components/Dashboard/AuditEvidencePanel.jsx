import React from 'react';
import AuditPackSection from './AuditPackSection';

/* ── main component ──────────────────────────────────────────────────── */

export default function AuditEvidencePanel({
  data,
  underwriterSummary,
}) {
  if (!data) return null;

  return (
    <div className="space-y-5">

      {/* ── Audit Pack ── */}
      <AuditPackSection data={data} underwriterSummary={underwriterSummary} />

    </div>
  );
}
