package utils

import (
	"crypto/rand"
	"encoding/hex"
)

// GenerateRandomHex generates a random hex string of given length
func GenerateRandomHex(n int) (string, error) {
	bytes := make([]byte, n)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}
