package infrastructure

import (
	"go.uber.org/zap"
)

// Logger is the global structured logger
// LEARNING: zap is the fastest structured logger for Go (much faster than logrus)
// It uses reflection-free JSON encoding
var Logger *zap.SugaredLogger

func init() {
	InitLogger()
}

// InitLogger initializes the global logger
func InitLogger() {
	var logger *zap.Logger
	var err error

	// Use development logger for debugging, production for performance
	if true { // Check env
		logger, err = zap.NewDevelopment()
	} else {
		logger, err = zap.NewProduction()
	}

	if err != nil {
		panic(err)
	}

	Logger = logger.Sugar()
}
