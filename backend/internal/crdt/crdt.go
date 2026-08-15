package crdt

// LWWRegister represents a Last-Write-Wins Register CRDT
type LWWRegister[T any] struct {
	Value     T
	Timestamp int64
}

// NewLWWRegister creates a new LWWRegister
func NewLWWRegister[T any](initial T, ts int64) *LWWRegister[T] {
	return &LWWRegister[T]{
		Value:     initial,
		Timestamp: ts,
	}
}

// Update updates the value if the timestamp is newer
func (r *LWWRegister[T]) Update(val T, ts int64) bool {
	if ts > r.Timestamp {
		r.Value = val
		r.Timestamp = ts
		return true
	}
	return false
}
