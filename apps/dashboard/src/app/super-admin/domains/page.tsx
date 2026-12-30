'use client';

import { useSuperDomains } from '@jastip/api-client';
import { ErrorText, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminDomainsPage() {
  const domains = useSuperDomains();
  return (
    <RequireRole role="super">
      <Shell role="super" title="Domain Tenant">
        <Notice tone="info">
          MVP hanya memakai subdomain platform. Custom domain penuh (verifikasi DNS & SSL) belum tersedia dan endpoint tambah custom domain membalas 501.
        </Notice>
        <div className="mt-3 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="p-3">Hostname</th>
                <th className="p-3">Tenant</th>
                <th className="p-3">Tipe</th>
                <th className="p-3">Utama</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {(domains.data || []).map((domain) => (
                <tr key={domain.id} className="border-b last:border-b-0">
                  <td className="p-3 font-medium">{domain.hostname}</td>
                  <td className="p-3">{domain.tenant.name} ({domain.tenant.slug})</td>
                  <td className="p-3">{domain.type}</td>
                  <td className="p-3">{domain.isPrimary ? 'Ya' : 'Tidak'}</td>
                  <td className="p-3">{domain.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {domains.isLoading ? <LoadingText /> : null}
        {domains.isError ? <ErrorText message="Gagal memuat domain." /> : null}
      </Shell>
    </RequireRole>
  );
}
