package infrastructure

import (
	"time"

	"github.com/spf13/viper"
)

// Config holds all application configuration
// LEARNING: Viper is the most popular configuration library for Go
// It supports env vars, config files, flags, and remote config
type Config struct {
	// Database
	DatabaseURL string `mapstructure:"DATABASE_URL"`
	DBMaxConns  int    `mapstructure:"DB_MAX_CONNS"`
	DBMinConns  int    `mapstructure:"DB_MIN_CONNS"`

	// Server
	ServerPort string `mapstructure:"SERVER_PORT"`
	GRPCPort   string `mapstructure:"GRPC_PORT"`
	Env        string `mapstructure:"ENV"`

	// Security
	JWTSecret string        `mapstructure:"JWT_SECRET"`
	JWTExpiry time.Duration `mapstructure:"JWT_EXPIRY"`

	// Worker
	WorkerConcurrency  int           `mapstructure:"WORKER_CONCURRENCY"`
	WorkerPollInterval time.Duration `mapstructure:"WORKER_POLL_INTERVAL"`
	WorkerMaxRetries   int           `mapstructure:"WORKER_MAX_RETRIES"`

	// WebSocket
	WSReadBuffer  int `mapstructure:"WS_READ_BUFFER"`
	WSWriteBuffer int `mapstructure:"WS_WRITE_BUFFER"`

	// Metrics
	MetricsPort  string `mapstructure:"METRICS_PORT"`
	EnablePprof  bool   `mapstructure:"ENABLE_PPROF"`
}

// LoadConfig reads configuration from environment variables and .env file
// LEARNING: Go prefers 12-factor app configuration (env vars over config files)
func LoadConfig() *Config {
	viper.SetDefault("SERVER_PORT", "8080")
	viper.SetDefault("GRPC_PORT", "50051")
	viper.SetDefault("DATABASE_URL", "postgres://taskflow:taskflow@localhost:5432/taskflow?sslmode=disable")
	viper.SetDefault("DB_MAX_CONNS", 25)
	viper.SetDefault("DB_MIN_CONNS", 5)
	viper.SetDefault("JWT_SECRET", "change-me-in-production")
	viper.SetDefault("JWT_EXPIRY", "24h")
	viper.SetDefault("WORKER_CONCURRENCY", 10)
	viper.SetDefault("WORKER_POLL_INTERVAL", "5s")
	viper.SetDefault("WORKER_MAX_RETRIES", 3)
	viper.SetDefault("WS_READ_BUFFER", 1024)
	viper.SetDefault("WS_WRITE_BUFFER", 1024)
	viper.SetDefault("METRICS_PORT", "9090")
	viper.SetDefault("ENABLE_PPROF", true)
	viper.SetDefault("ENV", "development")

	viper.AutomaticEnv() // Read from environment variables

	var config Config
	if err := viper.Unmarshal(&config); err != nil {
		Logger.Fatal("Failed to load config", "error", err)
	}

	return &config
}
