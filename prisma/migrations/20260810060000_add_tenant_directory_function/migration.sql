-- Resolve a tenant slug without granting the runtime role unrestricted reads of
-- RLS-protected tenant tables. This function should be owned by the privileged
-- migration/provisioning role, not the tenant-scoped runtime role.
CREATE FUNCTION public.resolve_tenant_slug(input_slug varchar)
RETURNS TABLE (id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT tenants.id
  FROM public.tenants
  WHERE tenants.slug = input_slug
$$;
