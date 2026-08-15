package utils

import (
	"time"
)

// NowUTC returns the current UTC timestamp
func NowUTC() time.Time {
	return time.Now().UTC()
}
