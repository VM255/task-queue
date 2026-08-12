package infrastructure

import (
	"context"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"taskflow/backend/internal/service"
	pb "taskflow/backend/api/proto"
)

// GRPCServer implements the gRPC service defined in the proto file
// LEARNING: gRPC is used for high-performance internal service communication
// It's much faster than REST for microservices
type GRPCServer struct {
	pb.UnimplementedTaskFlowServer
	jobService service.JobService
}

// NewGRPCServer creates a new gRPC server instance
func NewGRPCServer(jobService service.JobService) *GRPCServer {
	return &GRPCServer{jobService: jobService}
}

// SubmitJob handles job submission via gRPC
func (s *GRPCServer) SubmitJob(ctx context.Context, req *pb.SubmitJobRequest) (*pb.JobResponse, error) {
	// Convert proto request to service request
	createReq := service.CreateJobRequest{
		QueueID:    req.QueueId,
		Name:       req.Name,
		Type:       req.Type,
		Payload:    req.Payload,
		Priority:   int(req.Priority),
		MaxRetries: int(req.MaxRetries),
		TenantID:   req.TenantId,
	}

	job, err := s.jobService.CreateJob(ctx, createReq)
	if err != nil {
		return nil, status.Error(codes.Internal, err.Error())
	}

	return &pb.JobResponse{
		Id:     job.ID.String(),
		Status: string(job.Status),
	}, nil
}

// GetJobStatus retrieves job status via gRPC
func (s *GRPCServer) GetJobStatus(ctx context.Context, req *pb.JobStatusRequest) (*pb.JobStatusResponse, error) {
	// Parse UUID from string
	// Implementation would call jobService.GetJob
	return &pb.JobStatusResponse{
		JobId:  req.JobId,
		Status: "pending",
	}, nil
}
