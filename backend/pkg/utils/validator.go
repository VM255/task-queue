package utils

import "strings"

// IsValidTenantID checks if a tenant ID is non-empty
func IsValidTenantID(tenantID string) bool {
	return strings.TrimSpace(tenantID) != ""
}
