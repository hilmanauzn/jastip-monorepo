function cleanUrl(value, fallback) {
  return (value || fallback).replace(/\/+$/, '');
}

export const env = {
  storefrontUrl: cleanUrl(process.env.QA_STOREFRONT_URL, 'http://localhost:3000'),
  backofficeUrl: cleanUrl(process.env.QA_BACKOFFICE_URL, 'http://localhost:3001'),
  apiUrl: cleanUrl(process.env.QA_API_URL, 'http://localhost:8080'),
  tenantHost: process.env.QA_TENANT_HOST || '',
  tenantSlug: process.env.QA_TENANT_SLUG || '',
  tenantName: process.env.QA_TENANT_NAME || process.env.QA_TENANT_SLUG || '',
  secondTenantSlug: process.env.QA_SECOND_TENANT_SLUG || '',
  secondTenantName:
    process.env.QA_SECOND_TENANT_NAME || process.env.QA_SECOND_TENANT_SLUG || '',
  adminEmail: process.env.QA_ADMIN_EMAIL || '',
  adminPassword: process.env.QA_ADMIN_PASSWORD || '',
  rejastiperEmail: process.env.QA_REJASTIPER_EMAIL || '',
  rejastiperPassword: process.env.QA_REJASTIPER_PASSWORD || '',
  superEmail: process.env.QA_SUPERADMIN_EMAIL || '',
  superPassword: process.env.QA_SUPERADMIN_PASSWORD || '',
  customerEmail: process.env.QA_CUSTOMER_EMAIL || '',
  customerPassword: process.env.QA_CUSTOMER_PASSWORD || '',
  claimPool: process.env.QA_CLAIM_POOL === '1',
};

export function url(base, pathname = '/') {
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  return `${base.replace(/\/+$/, '')}${pathname}`;
}

export function hasAdmin() {
  return Boolean(env.adminEmail && env.adminPassword);
}

export function hasRejastiper() {
  return Boolean(env.rejastiperEmail && env.rejastiperPassword);
}

export function hasSuperAdmin() {
  return Boolean(env.superEmail && env.superPassword);
}

export function hasCustomer() {
  return Boolean(env.customerEmail && env.customerPassword);
}
