package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/spf13/cobra"
	"taskflow/backend/internal/infrastructure"
	"taskflow/backend/internal/repository"
)

// LEARNING: Cobra is the standard CLI framework for Go (like Commander for Node)
// Used by Kubernetes, Docker, Hugo, and many other Go projects
func main() {
	var rootCmd = &cobra.Command{
		Use:   "taskflow",
		Short: "TaskFlow CLI - Manage your distributed task queue",
	}

	config := infrastructure.LoadConfig()

	// Migrate command
	var migrateCmd = &cobra.Command{
		Use:   "migrate [up|down]",
		Short: "Run database migrations",
		Args:  cobra.ExactArgs(1),
		Run: func(cmd *cobra.Command, args []string) {
			direction := args[0]
			if direction == "up" {
				if err := repository.RunMigrations(config.DatabaseURL); err != nil {
					log.Fatal(err)
				}
				fmt.Println("Migrations applied successfully")
			} else if direction == "down" {
				fmt.Println("Rollback not implemented in demo")
			}
		},
	}

	// Seed command
	var seedCmd = &cobra.Command{
		Use:   "seed",
		Short: "Seed database with sample data",
		Run: func(cmd *cobra.Command, args []string) {
			ctx := context.Background()
			dbPool, err := repository.NewPostgresPool(ctx, config.DatabaseURL)
			if err != nil {
				log.Fatal(err)
			}
			defer dbPool.Close()

			repo := repository.NewJobRepository(dbPool)
			if err := repo.SeedSampleData(ctx); err != nil {
				log.Fatal(err)
			}
			fmt.Println("Sample data seeded successfully")
		},
	}

	// Status command
	var statusCmd = &cobra.Command{
		Use:   "status",
		Short: "Check system status",
		Run: func(cmd *cobra.Command, args []string) {
			ctx := context.Background()
			dbPool, err := repository.NewPostgresPool(ctx, config.DatabaseURL)
			if err != nil {
				log.Fatal(err)
			}
			defer dbPool.Close()

			repo := repository.NewJobRepository(dbPool)
			stats, err := repo.GetStats(ctx)
			if err != nil {
				log.Fatal(err)
			}

			fmt.Println("=== TaskFlow System Status ===")
			fmt.Printf("Pending Jobs:    %d\n", stats.Pending)
			fmt.Printf("Running Jobs:    %d\n", stats.Running)
			fmt.Printf("Completed Jobs:  %d\n", stats.Completed)
			fmt.Printf("Failed Jobs:     %d\n", stats.Failed)
			fmt.Printf("Dead Letter:     %d\n", stats.DeadLetter)
		},
	}

	rootCmd.AddCommand(migrateCmd, seedCmd, statusCmd)

	if err := rootCmd.Execute(); err != nil {
		log.Fatal(err)
		os.Exit(1)
	}
}
